import { calm, TAU } from './shared';

const SPARE = 60; // extra width on both sides, so that swaying rows never show a gap
const ROW = 3;

// Parts of the canvas height. Home.css makes it 115% of the screen: 45% spare sky above it, 43.4% to
// the shore, and the rest is reflection
const SHORE = 88.4 / 115;
const SPARE_SKY = 45 / 88.4; // of the part above the shore

function paint(width, height, sharp) {
    const top = height * SPARE_SKY;
    const size = Math.min(1.5, (height - top) / 300); // of the castle, so it fits under the title
    const canvas = document.createElement('canvas');
    const c = canvas.getContext('2d');
    canvas.width = (width + SPARE * 2) * sharp;
    canvas.height = height * sharp;
    c.scale(sharp, sharp);
    c.translate(SPARE, 0);

    const sky = c.createLinearGradient(0, top, 0, height);
    sky.addColorStop(0, '#ffe9b8');
    sky.addColorStop(0.55, '#ffc27d');
    sky.addColorStop(1, '#ff8f78');
    c.fillStyle = sky;
    c.fillRect(-SPARE, 0, width + SPARE * 2, height);
    for (const [radius, color] of [[150, 'rgba(255, 255, 255, .22)'], [118, 'rgba(255, 255, 255, .35)'], [88, '#fff6cf']]) {
        c.fillStyle = color;
        c.beginPath();
        c.arc(width / 2, height - 70 * size, radius * size, 0, TAU);
        c.fill();
    }

    // Points are [part of the width from the middle of a phone, height above the water]
    const hills = (points, color) => {
        const stretch = Math.max(390, width);
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(-SPARE, height);
        for (const [x, y] of points) c.lineTo(width / 2 + (x - 0.5) * stretch, height - y * size);
        c.lineTo(width + SPARE, height);
        c.fill();
    };
    hills([[-0.2, 40], [0, 62], [0.14, 44], [0.28, 74], [0.42, 48], [0.6, 60], [0.78, 40], [0.9, 78], [1.2, 50]], '#ff9d8f');
    hills([[-0.2, 20], [0.06, 34], [0.2, 22], [0.34, 42], [0.66, 42], [0.84, 20], [1, 36], [1.2, 22]], '#d9607f');

    // From here 0, 0 is the middle of the island at the water
    c.translate(width / 2, height);
    c.scale(size, size);
    const tower = (x, base, wide, tall, roof) => {
        const left = x - wide / 2;
        const walls = -base - tall;
        c.fillStyle = '#7a2a78';
        c.fillRect(left, walls, wide, tall);
        c.fillStyle = roof;
        c.beginPath();
        c.moveTo(left - 4, walls);
        c.lineTo(x, walls - wide * 1.5);
        c.lineTo(left + wide + 4, walls);
        c.fill();
        c.fillStyle = '#ffe07a';
        c.fillRect(x - 2, walls + 9, 4, 8);
    };
    c.fillStyle = '#7a2a78';
    c.fillRect(-44, -70, 88, 40);
    tower(-44, 34, 17, 50, '#12a5ad');
    tower(44, 34, 17, 50, '#12a5ad');
    tower(-17, 40, 18, 66, '#ff6b57');
    tower(20, 40, 15, 54, '#ff6b57');
    tower(0, 44, 24, 88, '#12a5ad');

    c.fillStyle = '#4c1c63';
    c.beginPath();
    c.moveTo(-273, 0);
    for (const [x, y] of [[-148, 4], [-94, 24], [-39, 40], [39, 40], [94, 24], [148, 4], [273, 0]]) c.lineTo(x, -y);
    c.fill();
    return canvas;
}

// The home screen: the island at sunrise. It is drawn once, and only its reflection moves
export default class Island {
    constructor(canvas) {
        this.canvas = canvas;
        this.context = canvas.getContext('2d');
        this.busy = false;
    }

    resize(width, height) {
        const { canvas, context: c } = this;
        this.sharp = Math.min(2, window.devicePixelRatio || 1);
        this.width = width;
        this.height = height;
        this.shore = Math.round(height * SHORE);
        this.picture = paint(width, this.shore, this.sharp);
        canvas.width = Math.round(width * this.sharp);
        canvas.height = Math.round(height * this.sharp);
        c.scale(this.sharp, this.sharp);
        this.copy(0, 0, 0, this.shore, 0);
    }

    // Copies a strip of the picture: from this height to that one
    copy(from, to, shift, tall, overlap) {
        const { context: c, picture, sharp, width } = this;
        c.drawImage(picture, (SPARE + shift) * sharp, from * sharp, width * sharp, tall * sharp, 0, to, width, tall + overlap);
    }

    draw(seconds) {
        const { canvas, context: c } = this;
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (!width || !height) return;
        if (width !== this.width || height !== this.height) this.resize(width, height);

        const { shore } = this;
        const t = calm.matches ? 0 : seconds;
        c.clearRect(0, shore, width, height - shore);
        for (let y = 0; y < height - shore; y += ROW) {
            const deep = y / (height - shore);
            const shift = Math.sin(y * 0.22 + t * 2.2) * (1.5 + deep * 13);
            const from = Math.max(0, shore - ROW - y * 1.3 + Math.sin(y * 0.17 - t * 2) * (1 + deep * 6));
            c.globalAlpha = 1 - deep * deep; // fades into the real water below
            this.copy(from, shore + y, shift, ROW, 0.6);
        }
        c.globalAlpha = 1;
    }
}
