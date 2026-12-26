import React from 'react';
import { DAGGER, FIGURES } from './figures';
import { BROKEN_SWORD, RUST, sideOf, STEEL, TINTS, WHOLE_SWORD } from './paint';

const Shapes = ({ shapes, colors }) => shapes.map(([key, d, mirrored], i) => (
    <React.Fragment key={i}>
        <path d={d} fill={colors[key]} />
        {mirrored && <path d={d} fill={colors[key]} transform="matrix(-1 0 0 1 200 0)" />}
    </React.Fragment>
));

// The symbol of a character on a round badge
export default function Figure({ role }) {
    return (
        <svg className={`figure ${sideOf(role)}`} viewBox="-34 -34 268 268" aria-hidden="true">
            <g><Shapes shapes={FIGURES[role]} colors={TINTS[role]} /></g>
        </svg>
    );
}

// The Assassin's dagger, with the point up
export function Dagger() {
    return (
        <svg viewBox="0 0 200 200" aria-hidden="true">
            <g transform="rotate(180 100 100)"><Shapes shapes={DAGGER} colors={TINTS.assassin} /></g>
        </svg>
    );
}

// colors: replaces some of the usual ones. c is the guard, a is the grip
export function Sword({ broken, colors }) {
    return (
        <svg viewBox="0 0 120 240" aria-hidden="true">
            <Shapes shapes={broken ? BROKEN_SWORD : WHOLE_SWORD} colors={{ ...(broken ? RUST : STEEL), ...colors }} />
        </svg>
    );
}
