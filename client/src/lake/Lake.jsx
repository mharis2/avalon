import React, { useLayoutEffect, useRef } from 'react';
import lake from './engine';

// The water, and the drops that fly above it. Both stay while the screens between them come and go.
export default function Lake({ children }) {
    const root = useRef(null);
    const water = useRef(null);
    const splash = useRef(null);

    useLayoutEffect(() => lake.start(root.current, water.current, splash.current), []);

    return (
        <div className="lake" ref={root}>
            <canvas className="water" ref={water} aria-hidden="true" />
            {children}
            <canvas className="splash" ref={splash} aria-hidden="true" />
        </div>
    );
}
