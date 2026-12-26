import React from 'react';
import { FIGURES } from './figures';
import { BROKEN_SWORD, DRESS, RUST, STEEL, WHOLE_SWORD } from './paint';

const Shapes = ({ shapes, colors }) => shapes.map(([key, d, mirrored], i) => (
    <React.Fragment key={i}>
        <path d={d} fill={colors[key]} />
        {mirrored && <path d={d} fill={colors[key]} transform="matrix(-1 0 0 1 200 0)" />}
    </React.Fragment>
));

// The face of a character
export default function Figure({ role }) {
    return (
        <svg className="figure" viewBox="0 -8 200 248" aria-hidden="true">
            <Shapes shapes={FIGURES[role]} colors={DRESS[role]} />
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
