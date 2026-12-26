/*
 * Skull Dodge: tap to keep the skull in the air, and fly through the gaps.
 * The world is 320 wide and 480 high, and every speed is per second, so it plays the same on every screen.
 * MiniGame.jsx shows the words and passes the taps on.
 */
export const WIDTH = 320;
export const HEIGHT = 480;

const STEP = 1 / 120; // seconds. The world moves in small equal steps, however many frames a screen shows
const GRAVITY = 2340;
const FLAP = -540;
const SPEED = 270;

const PIPE_EVERY = 1; // seconds
const PIPE_WIDTH = 48;
const GAP = 140;

const SKULL_X = 80;
const SKULL_RADIUS = 14;
const REST = 0.6; // seconds after a crash or a pause in which taps don't count, so nobody taps them away
const SKULL_BOX = 44;

const NEON = '#4f8cff';
const GLOW = [[10, 0.12], [6, 0.22], [2, 1]]; // line width and strength. Much faster than a blurred shadow

// Drawing an emoji takes longer than everything else together, so it is drawn once, large enough for a sharp screen
let skull = null;

function paintSkull() {
    skull = document.createElement('canvas');
    skull.width = SKULL_BOX * 3;
    skull.height = SKULL_BOX * 3;
    const c = skull.getContext('2d');
    c.scale(3, 3);
    c.font = '28px serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#ffffff';
    c.fillText('💀', SKULL_BOX / 2, SKULL_BOX / 2 + 2);
    return skull;
}

export default class SkullDodge {
    constructor() {
        this.best = 0;
        this.reset();
    }

    // 'ready' | 'playing' | 'paused' | 'over'
    enter(stage) {
        this.stage = stage;
        this.since = 0;
    }

    reset() {
        this.enter('ready');
        this.score = 0;
        this.isBest = false;
        this.clock = 0;
        this.spare = 0;
        this.y = HEIGHT * 0.4;
        this.speed = 0;
        this.pipes = [];
        this.nextPipe = PIPE_EVERY;
        this.bits = [];
    }

    // Nothing moves any more, so there is nothing to draw
    get still() {
        return this.stage === 'paused' || (this.stage === 'over' && this.since > 2);
    }

    tap() {
        if (this.since < REST) {
            if (this.stage === 'over') return;
            if (this.stage === 'paused') {
                this.since = 0; // somebody who was playing first has to stop tapping
                return;
            }
        }
        if (this.stage === 'over') this.reset();
        if (this.stage !== 'playing') this.enter('playing');
        this.speed = FLAP;
    }

    pause() {
        if (this.stage === 'playing') this.enter('paused');
    }

    advance(seconds) {
        this.spare += seconds;
        for (; this.spare >= STEP; this.spare -= STEP) this.step();
    }

    step() {
        this.since += STEP;
        if (this.stage === 'paused') return;
        if (this.stage !== 'over') this.clock += STEP;
        if (this.stage === 'ready') {
            this.y = HEIGHT * 0.4 + Math.sin(this.clock * 3.3) * 8;
            return;
        }
        this.speed += GRAVITY * STEP;
        this.y += this.speed * STEP;
        if (this.stage === 'over') {
            for (const bit of this.bits) {
                bit.speedY += 540 * STEP;
                bit.x += bit.speedX * STEP;
                bit.y += bit.speedY * STEP;
                bit.life -= 1.5 * STEP;
            }
            return;
        }

        this.nextPipe -= STEP;
        if (this.nextPipe <= 0) {
            this.nextPipe += PIPE_EVERY;
            this.pipes.push({ x: WIDTH + PIPE_WIDTH, gap: 60 + Math.random() * (HEIGHT - GAP - 120), passed: false });
        }
        for (const pipe of this.pipes) {
            pipe.x -= SPEED * STEP;
            if (!pipe.passed && pipe.x + PIPE_WIDTH < SKULL_X) {
                pipe.passed = true;
                this.score++;
            }
        }
        if (this.pipes[0]?.x < -PIPE_WIDTH) this.pipes.shift();

        const top = this.y - SKULL_RADIUS;
        const bottom = this.y + SKULL_RADIUS;
        const hitsPipe = this.pipes.some(({ x, gap }) => (
            SKULL_X + SKULL_RADIUS > x && SKULL_X - SKULL_RADIUS < x + PIPE_WIDTH && (top < gap || bottom > gap + GAP)
        ));
        if (hitsPipe || top < 0 || bottom > HEIGHT) this.crash();
    }

    crash() {
        this.enter('over');
        this.isBest = this.score > this.best;
        this.best = Math.max(this.best, this.score);
        this.speed = FLAP / 2; // it bounces once and falls off the screen
        this.bits = Array.from({ length: 14 }, () => ({
            x: SKULL_X,
            y: this.y,
            speedX: (Math.random() - 0.5) * 420,
            speedY: (Math.random() - 0.7) * 420,
            size: 2 + Math.random() * 4,
            life: 1,
        }));
    }

    // c: a 2D context that is scaled to the size of the world
    draw(c) {
        c.fillStyle = '#06060c';
        c.fillRect(0, 0, WIDTH, HEIGHT);

        c.fillStyle = 'rgba(79, 140, 255, .07)';
        for (let y = 40; y < HEIGHT; y += 40) c.fillRect(0, y, WIDTH, 1);
        for (let x = 40 - ((this.clock * 90) % 40); x < WIDTH; x += 40) c.fillRect(x, 0, 1, HEIGHT);

        c.strokeStyle = NEON;
        for (const { x, gap } of this.pipes) {
            for (const [y, height] of [[-20, gap + 20], [gap + GAP, HEIGHT]]) {
                c.fillStyle = '#14143a';
                c.fillRect(x, y, PIPE_WIDTH, height);
                for (const [width, strength] of GLOW) {
                    c.globalAlpha = strength;
                    c.lineWidth = width;
                    c.strokeRect(x, y, PIPE_WIDTH, height);
                }
                c.globalAlpha = 1;
            }
        }

        c.fillStyle = '#ff4f6d';
        for (const { x, y, size, life } of this.bits) {
            if (life <= 0) continue;
            c.globalAlpha = life;
            c.beginPath();
            c.arc(x, y, size, 0, Math.PI * 2);
            c.fill();
        }
        c.globalAlpha = 1;

        c.save();
        c.translate(SKULL_X, this.y);
        if (this.stage !== 'ready') c.rotate(Math.min(1.2, this.speed / 1150));
        c.drawImage(skull || paintSkull(), -SKULL_BOX / 2, -SKULL_BOX / 2, SKULL_BOX, SKULL_BOX);
        c.restore();
    }
}
