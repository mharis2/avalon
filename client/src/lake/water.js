import { calm, rgb } from './shared';

/*
 * The water behind every screen. One WebGL shader draws everything that is liquid:
 * the waves, the rings, the flood that changes the color, and the players' drops.
 */

// Four colors each: far away, in the middle, up close, and the light on the waves.
// `pale` means that light text reads best on it.
export const MOODS = {
    dawn: { colors: ['#ffe3ae', '#ff9d85', '#12a5ad', '#fffbe8'] },
    day: { colors: ['#d5fbe4', '#4fdccb', '#0c9db6', '#ffffff'] },
    night: { colors: ['#1c5fa8', '#0e2f6b', '#071a40', '#8fe3ff'], pale: true },
    gold: { colors: ['#fff3b8', '#ffc73f', '#ff9430', '#ffffff'] },
    blood: { colors: ['#ff5d55', '#b5123f', '#3c0524', '#ffc2a6'], pale: true },
    dusk: { colors: ['#ff8a6b', '#97307f', '#1f1150', '#ffd9bd'], pale: true },
};

const MAX_RINGS = 8;
const MAX_DROPS = 11; // ten players, and the water that joins a team
const RING_LIFE = 3.5; // seconds
const MOST_PIXELS = 1.4e6; // on a large window the water is drawn softer instead of slower

const VERTEX = 'attribute vec2 corner; void main() { gl_Position = vec4(corner, 0., 1.); }';

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time, scale;
uniform vec3 from[4], to[4];      // the colors before and after the flood
uniform vec3 flood;               // x, y, radius
uniform vec4 rings[${MAX_RINGS}];         // x, y, age, strength
uniform vec4 drops[${MAX_DROPS}];        // x, y, radius
uniform vec3 colors[${MAX_DROPS}];

float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float waves(vec2 p) { return noise(p) * .62 + noise(p * 2.1 + 3.7) * .38; }
vec3 depth(vec3 c[4], float y) { return y < .5 ? mix(c[0], c[1], smoothstep(0., .5, y)) : mix(c[1], c[2], smoothstep(.5, 1., y)); }

void main() {
    vec2 p = gl_FragCoord.xy / scale;
    p.y = size.y - p.y;
    vec2 q = p / (70. + p.y * .09); // waves look smaller further away

    // Two layers of waves that drift apart. Where they meet, light collects.
    float a = waves(q * vec2(.8, 1.9) + vec2(time * .12, time * .10));
    float b = waves(q * vec2(1.1, 2.3) + vec2(-time * .10, time * .06) + 5.);
    vec2 bend = vec2(a - .5, b - .5);

    float ring = 0.;
    for (int i = 0; i < ${MAX_RINGS}; i++) {
        vec4 r = rings[i];
        if (r.w > 0.) {
            vec2 v = p - r.xy;
            float l = length(v), e = l - r.z * 250.;
            float c = sin(e * .15) * r.w * exp(-abs(e) * .028 - r.z * 1.5);
            ring += c;
            bend += v / (l + 1.) * c * .6;
        }
    }
    ring = clamp(ring, -.55, .8);

    float y = clamp(p.y / size.y + bend.y * .30 + bend.x * .12, 0., 1.);
    float edge = length(p - flood.xy) + (waves(q * 1.3 + time * .15) - .5) * 210. + bend.x * 70.;
    float flooded = smoothstep(flood.z + 10., flood.z - 10., edge);
    vec3 color = mix(depth(from, y), depth(to, y), flooded);
    vec3 light = mix(from[3], to[3], flooded);

    float meet = abs(a - b);
    color = mix(color, light, smoothstep(.045, 0., meet) * .34 + smoothstep(.16, 0., meet) * .10);
    color += light * max(ring, 0.) * .34;
    color *= 1. - max(-ring, 0.) * .30;
    if (flood.z > 1.) color = mix(color, to[3], smoothstep(24., 0., abs(edge - flood.z)) * .75);

    // Every drop adds to one sum. Where it passes 1 there is a drop, so two that come close run together.
    // seating.js uses the same sum to keep players apart who are not a team.
    float sum = 0., weight = 0.;
    vec3 mixed = vec3(0.);
    vec2 slope = vec2(0.);
    for (int i = 0; i < ${MAX_DROPS}; i++) {
        vec4 o = drops[i];
        if (o.z > 1.) {
            vec2 r = p + bend * 9. - o.xy;
            float d = dot(r, r) + 1., k = o.z * o.z / d, w = k * k * k;
            sum += k;
            slope += r * k / d;
            mixed += colors[i] * w;
            weight += w;
        }
    }
    if (sum > .3) {
        mixed /= weight;
        float rim = 1. / sqrt(sum), inside = smoothstep(.96, 1.05, sum);
        color *= 1. - .26 * smoothstep(.45, .98, sum) * (1. - inside); // a soft shadow around it
        float lit = dot(normalize(slope + 1e-6) * min(rim, 1.), normalize(vec2(-.45, -.8)));
        vec3 drop = mixed * (.90 + .22 * lit) + vec3(1.) * pow(max(lit, 0.), 7.) * .75;
        drop = mix(drop, light, smoothstep(.80, 1., rim) * .42);
        color = mix(color, drop, inside);
    }
    gl_FragColor = vec4(color, 1.);
}`;

export default class Water {
    constructor(canvas, mood) {
        this.canvas = canvas;
        this.from = MOODS[mood];
        this.to = MOODS[mood];
        this.flooding = null; // { x, y, start, radius } while a new color spreads
        this.rings = [];
        this.width = 0;
        this.height = 0;

        this.sharpness = 1;
        this.times = [];
        this.before = 0;
        this.settled = false;

        this.compile = this.compile.bind(this);
        this.onLost = (e) => {
            e.preventDefault(); // without this the browser never gives the drawing back
            this.gl = null;
        };
        canvas.addEventListener('webglcontextlost', this.onLost);
        canvas.addEventListener('webglcontextrestored', this.compile);
        this.compile();
    }

    destroy() {
        this.canvas.removeEventListener('webglcontextlost', this.onLost);
        this.canvas.removeEventListener('webglcontextrestored', this.compile);
        this.gl = null;
    }

    compile() {
        const gl = this.canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
        if (!gl || gl.isContextLost()) return;
        const program = gl.createProgram();
        for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            gl.attachShader(program, shader);
        }
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return; // the screens fall back to plain colors
        gl.useProgram(program);

        // One triangle that covers the whole canvas
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const corner = gl.getAttribLocation(program, 'corner');
        gl.enableVertexAttribArray(corner);
        gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

        this.at = {};
        for (const name of ['size', 'time', 'scale', 'from', 'to', 'flood', 'rings', 'drops', 'colors']) {
            this.at[name] = gl.getUniformLocation(program, name);
        }
        this.data = {
            from: new Float32Array(12),
            to: new Float32Array(12),
            rings: new Float32Array(MAX_RINGS * 4),
            drops: new Float32Array(MAX_DROPS * 4),
            colors: new Float32Array(MAX_DROPS * 3),
        };
        this.gl = gl;
        if (this.width) this.resize(this.width, this.height);
    }

    resize(width, height) {
        this.width = width;
        this.height = height;
        const most = Math.sqrt(MOST_PIXELS / (width * height));
        this.scale = Math.min(1.25, window.devicePixelRatio || 1, most) * this.sharpness;
        this.canvas.width = Math.round(width * this.scale);
        this.canvas.height = Math.round(height * this.scale);
        this.gl?.viewport(0, 0, this.canvas.width, this.canvas.height);
    }

    ring(x, y, strength) {
        if (calm.matches) return;
        this.rings.unshift({ x, y, strength, age: 0 });
        this.rings.length = Math.min(MAX_RINGS, this.rings.length);
    }

    flood(mood, x, y) {
        // A flood that already covers most of the screen counts as finished. An earlier one is dropped.
        if (this.flooding && this.flooding.radius > this.width * 0.4) this.from = this.to;
        this.to = MOODS[mood];
        this.flooding = { x, y, start: performance.now(), radius: 0 };
        if (calm.matches) this.settle();
    }

    settle() {
        this.from = this.to;
        this.flooding = null;
    }

    // drops: [{ x, y, r, color }]
    draw(seconds, dt, drops) {
        const { gl, at, data, flooding } = this;
        if (flooding) {
            const reach = 260 + Math.hypot(Math.max(flooding.x, this.width - flooding.x), Math.max(flooding.y, this.height - flooding.y));
            // By the clock and not by the frame, so a slow phone never lags behind the reveal
            flooding.radius = 172 * (Math.exp((performance.now() - flooding.start) * 0.0023) - 1);
            if (flooding.radius >= reach) this.settle();
        }
        this.rings = this.rings.filter((ring) => (ring.age += dt) < RING_LIFE);
        if (!gl) return;

        this.from.colors.forEach((hex, i) => data.from.set(rgb(hex), i * 3));
        this.to.colors.forEach((hex, i) => data.to.set(rgb(hex), i * 3));
        data.rings.fill(0);
        this.rings.forEach((r, i) => data.rings.set([r.x, r.y, r.age, r.strength], i * 4));
        data.drops.fill(0);
        drops.slice(0, MAX_DROPS).forEach((o, i) => {
            data.drops.set([o.x, o.y, o.r], i * 4);
            data.colors.set(o.color, i * 3);
        });

        const front = this.flooding || { x: 0, y: 0, radius: 0 };
        gl.uniform2f(at.size, this.width, this.height);
        gl.uniform1f(at.time, calm.matches ? 8 : seconds);
        gl.uniform1f(at.scale, this.canvas.width / this.width);
        gl.uniform3fv(at.from, data.from);
        gl.uniform3fv(at.to, data.to);
        gl.uniform3f(at.flood, front.x, front.y, front.radius);
        gl.uniform4fv(at.rings, data.rings);
        gl.uniform4fv(at.drops, data.drops);
        gl.uniform3fv(at.colors, data.colors);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    /*
     * If the device cannot keep up, draw the water softer. If that does not help, the limit is somewhere
     * else (a phone in low power mode shows 30 frames a second whatever we do), so go back to sharp.
     */
    adapt(ms) {
        if (this.settled || !this.gl || ms > 200) return;
        this.times.push(ms);
        if (this.times.length < 45) return;
        const typical = this.times.sort((a, b) => a - b)[22];
        this.times = [];

        if (this.before && typical > this.before * 0.85) {
            this.sharpness /= 0.75;
            this.settled = true;
        } else if (typical > 22 && this.sharpness > 0.5) {
            this.before = typical;
            this.sharpness *= 0.75;
        } else {
            this.before = 0;
            return;
        }
        this.resize(this.width, this.height);
    }
}
