import { FIGURES, SWORD } from './figures';
import { TAU } from './shared';

/*
 * The still part of every card: a symbol or a sword standing at the water's edge.
 * Each picture is drawn once and kept. reflection.js adds the moving water below it.
 */

export const CARD = {
    width: 240,
    height: 368,
    shore: 212, // where the water starts, counted from the top
    spare: 60, // extra width on both sides, so that swaying rows never show a gap
    sharp: 2, // pixels drawn for each pixel shown
};

// The keys are explained in figures.js
// They have to stand out from the badge and from the sun on the card, which is yellow for Good and orange for Evil
const GOOD = { c: '#ffc63d', e: '#e8951c', l: '#c5f1ea', w: '#ffffff', g: '#ff6b57' };
const EVIL = { a: '#cf2a55', b: '#5a1550', d: '#2a0b38', l: '#c9b2da', w: '#ffffff', g: '#ffe45c' };

export const TINTS = {
    merlin: { ...GOOD, a: '#2f6fe0', b: '#1c3f9e', d: '#122a6e' },
    percival: { ...GOOD, a: '#b9652c', b: '#8a4420', c: '#f7ac25', d: '#4c1f14', e: '#d67f14', g: '#2f6fe0' },
    loyalServant: { ...GOOD, a: '#17a5a3', b: '#0b6672' },
    assassin: EVIL,
    morgana: { ...EVIL, a: '#a02fa8', b: '#6a1a7c', c: '#8a4a2a', l: '#f2dcf3' },
    mordred: { ...EVIL, b: '#54246e', c: '#7b4a96', d: '#210830', l: '#a57cc2' },
    oberon: { ...EVIL, a: '#38b377', b: '#14705c', c: '#5a2a58', d: '#0c3b33', l: '#b9f0c4', s: '#efffe6' },
    minion: { ...EVIL, b: '#6d5486', e: '#8a4a2a', l: '#a78fbf', w: '#e9def2' },
};

export const STEEL = { w: '#ffffff', l: '#a9e3ee', c: '#ffc63d', a: '#0e4f96', g: '#ff6b57' };
export const RUST = { w: '#f3c9c6', l: '#9c5a78', c: '#ff9a3d', a: '#3a0b2c', g: '#ffe45c' };

export const WHOLE_SWORD = [...SWORD.blade, ...SWORD.hilt];
export const BROKEN_SWORD = [...SWORD.broken, ...SWORD.hilt];

const SKY = {
    back: ['#2b7fd0', '#123f86', '#0b2a63'],
    good: ['#19b4b6', '#8fe6cf', '#fff0b8'],
    evil: ['#2a0b45', '#97234f', '#ff7a4d'],
};

const EVIL_CARDS = ['assassin', 'morgana', 'mordred', 'oberon', 'minion', 'fail'];

// 'back', 'good' or 'evil'
export const sideOf = (kind) => (kind === 'back' ? kind : EVIL_CARDS.includes(kind) ? 'evil' : 'good');

function drawShapes(c, shapes, colors) {
    for (const [key, d, mirrored] of shapes) {
        const path = new Path2D(d);
        c.fillStyle = colors[key];
        c.fill(path);
        if (mirrored) {
            c.save();
            c.transform(-1, 0, 0, 1, 200, 0);
            c.fill(path);
            c.restore();
        }
    }
}

function drawBack(c) {
    const middle = CARD.width / 2;
    for (let i = 0; i < 6; i++) {
        c.strokeStyle = `rgba(190, 240, 255, ${0.75 - i * 0.11})`;
        c.lineWidth = 5 - i * 0.6;
        c.beginPath();
        c.ellipse(middle, CARD.shore, 22 + i * 27, 18 + i * 24, 0, 0, TAU);
        c.stroke();
    }
    c.fillStyle = '#e9fbff';
    c.beginPath();
    c.arc(middle, CARD.shore, 10, 0, TAU);
    c.fill();
}

function drawScenery(c, evil) {
    const sun = [
        [104, evil ? 'rgba(255, 170, 110, .22)' : 'rgba(255, 255, 255, .28)'],
        [82, evil ? '#ff9a5c' : '#fff8d8'],
        [66, evil ? '#ffbf6e' : '#ffd75e'],
    ];
    for (const [radius, color] of sun) {
        c.fillStyle = color;
        c.beginPath();
        c.arc(CARD.width / 2, 104, radius, 0, TAU);
        c.fill();
    }
    c.fillStyle = evil ? 'rgba(42, 11, 69, .55)' : 'rgba(18, 140, 150, .45)';
    for (const [x, width, height] of [[15, 130, 46], [100, 120, 30], [225, 150, 54]]) {
        c.beginPath();
        c.ellipse(x, CARD.shore + 6, width / 2, height, 0, 0, TAU);
        c.fill();
    }
}

const pictures = {};

// kind: 'back', 'success', 'fail' or the key of a role
export function picture(kind) {
    if (pictures[kind]) return pictures[kind];
    const canvas = document.createElement('canvas');
    const c = canvas.getContext('2d');
    const wide = CARD.width + CARD.spare * 2;
    canvas.width = wide * CARD.sharp;
    canvas.height = CARD.shore * CARD.sharp;
    c.scale(CARD.sharp, CARD.sharp);
    c.translate(CARD.spare, 0);

    const sky = c.createLinearGradient(0, 0, 0, CARD.shore);
    SKY[sideOf(kind)].forEach((color, i) => sky.addColorStop(i / 2, color));
    c.fillStyle = sky;
    c.fillRect(-CARD.spare, 0, wide, CARD.shore);

    if (kind === 'back') {
        drawBack(c);
    } else {
        drawScenery(c, sideOf(kind) === 'evil');
        if (kind === 'success') {
            c.translate(58, 12);
            c.scale(124 / 120, 248 / 240);
            drawShapes(c, WHOLE_SWORD, STEEL);
        } else if (kind === 'fail') {
            c.translate(120, 212);
            c.rotate(-0.16);
            c.translate(-66, -196);
            c.scale(1.1, 1.1);
            drawShapes(c, BROKEN_SWORD, RUST);
        } else {
            c.translate(30, CARD.shore - 180);
            c.scale(0.9, 0.9);
            drawShapes(c, FIGURES[kind], TINTS[kind]);
        }
    }
    pictures[kind] = canvas;
    return canvas;
}
