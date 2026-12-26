import { CARD, picture, sideOf } from './paint';
import { calm } from './shared';

const DEPTH = { back: '6, 26, 64', good: '4, 90, 120', evil: '60, 5, 40' };
const ROW = 3; // height of the strips that the moving water is cut into

// A card that lives: its picture, and below it the same picture in moving water
export default class Reflection {
    constructor(canvas, kind) {
        canvas.width = CARD.width * CARD.sharp;
        canvas.height = CARD.height * CARD.sharp;
        this.context = canvas.getContext('2d');
        this.kind = kind;
        this.unrest = 0; // 1 right after the card turned, then calming down to 0
        this.glow = 0;
        this.glowColor = '';
        this.offset = Math.random() * 9; // so that two cards never move alike
    }

    get busy() {
        return this.unrest > 0 || this.glow > 0;
    }

    turn(kind) {
        if (kind === this.kind) return;
        this.kind = kind;
        this.unrest = calm.matches ? 0 : 1;
    }

    // One heartbeat. color is 'r, g, b'
    beat(color, unrest) {
        this.glow = 0.95;
        this.glowColor = color;
        this.unrest = calm.matches ? 0 : unrest;
    }

    draw(seconds, dt) {
        const { context: c, kind } = this;
        const { width, height, shore, spare, sharp } = CARD;
        const source = picture(kind);
        const t = calm.matches ? 0 : seconds + this.offset;

        this.unrest *= Math.exp(-dt * 2.6);
        if (this.unrest < 0.004) this.unrest = 0;
        const wild = this.unrest;

        c.setTransform(sharp, 0, 0, sharp, 0, 0);
        const strip = (from, to, shift, tall) => {
            const x = spare - Math.max(-spare, Math.min(spare, shift));
            c.drawImage(source, x * sharp, Math.max(0, from * sharp), width * sharp, tall * sharp, 0, to, width, tall + 0.6);
        };

        if (wild) {
            for (let y = 0; y < shore; y += ROW) {
                const from = y + Math.sin(y * 0.05 + t * 6) * wild * 22;
                const shift = (Math.sin(y * 0.09 + t * 7) * 52 + Math.sin(y * 0.031 - t * 4) * 34) * wild;
                strip(Math.min(shore - ROW, Math.max(0, from)), y, shift, ROW);
            }
        } else {
            strip(0, 0, 0, shore);
        }

        for (let y = 0; y < height - shore; y += ROW) {
            const deep = y / (height - shore);
            const from = shore - ROW - y * 1.25 + Math.sin(y * 0.2 + t * 3) * (1 + deep * 4);
            const shift = Math.sin(y * 0.21 + t * 2.6) * (1.5 + deep * 11) + Math.sin(y * 0.07 - t * 5) * 44 * wild;
            strip(from, shore + y, shift, ROW);
        }

        const shade = c.createLinearGradient(0, shore, 0, height);
        shade.addColorStop(0, `rgba(${DEPTH[sideOf(kind)]}, .22)`);
        shade.addColorStop(1, `rgba(${DEPTH[sideOf(kind)]}, .72)`);
        c.fillStyle = shade;
        c.fillRect(0, shore, width, height - shore);

        if (kind !== 'back') {
            c.fillStyle = 'rgba(255, 255, 255, .85)';
            for (let x = 0; x < width; x += 6) c.fillRect(x, shore - 1 + Math.sin(x * 0.07 + t * 2.2) * 1.6, 6.5, 2.4);
        }

        if (this.glow) {
            this.glow *= Math.exp(-dt * 6);
            if (this.glow < 0.01) this.glow = 0;
            const light = c.createRadialGradient(width / 2, shore, 0, width / 2, shore, 210);
            light.addColorStop(0, `rgba(${this.glowColor}, ${this.glow})`);
            light.addColorStop(1, `rgba(${this.glowColor}, 0)`);
            c.fillStyle = light;
            c.fillRect(0, 0, width, height);
        }
    }
}
