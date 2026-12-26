import React, { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import lake from './engine';
import Reflection from './reflection';

// kind: 'back', 'success', 'fail' or the key of a role. A change of kind turns the card over.
// A ref gets the Reflection, for heartbeats.
const Card = forwardRef(function Card({ kind, label }, ref) {
    const canvas = useRef(null);
    const card = useRef(null);

    useLayoutEffect(() => {
        card.current = new Reflection(canvas.current, kind);
        return lake.add(card.current);
    }, []);
    useLayoutEffect(() => card.current.turn(kind), [kind]);
    useImperativeHandle(ref, () => card.current, []);

    return <canvas className="card" ref={canvas} role="img" aria-label={label} />;
});

export default Card;
