import { calm, TAU } from './shared';

// Drops thrown into the air. The canvas lies over the whole screen and only runs while something flies.
export default class Splash {
    constructor(canvas) {
        this.canvas = canvas;
        this.context = canvas.getContext('2d');
        this.drops = [];
        this.running = false;
    }

    burst({ x, y, count, colors, speed, size, spread = 0 }) {
        const amount = calm.matches ? 0 : count;
        const pick = Math.random;
        for (let i = 0; i < amount; i++) {
            const angle = pick() * TAU;
            const v = speed * (0.35 + pick() * 0.65);
            this.drops.push({
                x: x + (pick() - 0.5) * spread,
                y: y + (pick() - 0.5) * spread,
                vx: Math.cos(angle) * v,
                vy: Math.sin(angle) * v,
                size: size[0] + pick() * (size[1] - size[0]),
                color: colors[Math.floor(pick() * colors.length)],
                age: 0,
                life: 0.8 + pick() * 0.9,
            });
        }
        if (this.running || !this.drops.length) return;
        this.running = true;
        this.last = performance.now();
        const scale = Math.min(2, window.devicePixelRatio || 1);
        this.width = this.canvas.clientWidth;
        this.height = this.canvas.clientHeight;
        this.canvas.width = Math.round(this.width * scale);
        this.canvas.height = Math.round(this.height * scale);
        this.context.scale(scale, scale);
        requestAnimationFrame((t) => this.frame(t));
    }

    frame(now) {
        const dt = Math.min(0.033, (now - this.last) / 1000);
        const c = this.context;
        this.last = now;
        c.clearRect(0, 0, this.width, this.height);
        this.drops = this.drops.filter((d) => {
            d.age += dt;
            if (d.age > d.life || d.y > this.height + 40) return false;
            const drag = Math.exp(-1.2 * dt);
            d.vx *= drag;
            d.vy = d.vy * drag + 1100 * dt;
            d.x += d.vx * dt;
            d.y += d.vy * dt;

            const s = d.size;
            c.save();
            c.globalAlpha = Math.min(1, (1 - d.age / d.life) * 2.5);
            c.fillStyle = d.color;
            c.translate(d.x, d.y);
            c.rotate(Math.atan2(d.vy, d.vx) + Math.PI / 2); // the pointed end trails behind
            c.beginPath();
            c.moveTo(0, s * 1.5);
            c.quadraticCurveTo(s * 0.8, 0, 0, -s * 0.7);
            c.quadraticCurveTo(-s * 0.8, 0, 0, s * 1.5);
            c.fill();
            c.restore();
            return true;
        });
        if (this.drops.length) {
            requestAnimationFrame((t) => this.frame(t));
        } else {
            this.running = false;
            c.clearRect(0, 0, this.width, this.height);
        }
    }
}
