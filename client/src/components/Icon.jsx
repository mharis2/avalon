import React from 'react';

// One family of line drawings, 24 × 24
const PATHS = {
    check: 'M20 6 9 17l-5-5',
    cross: 'M18 6 6 18M6 6l12 12',
    crown: 'M3 7l4.5 5L12 4l4.5 8L21 7l-2 12H5Z',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    book: 'M12 6.5C10 5 7 4.5 3 4.5V19c4 0 7 .5 9 2 2-1.5 5-2 9-2V4.5c-4 0-7 .5-9 2ZM12 6.5V21',
    list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
    door: 'M10 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5M16 17l5-5-5-5M21 12H9',
    game: 'M7 7h10a5 5 0 0 1 5 5l-.4 3.6a2.5 2.5 0 0 1-4.6 1.1L15.8 15H8.2L7 16.7a2.5 2.5 0 0 1-4.6-1.1L2 12a5 5 0 0 1 5-5ZM7.5 9.5v3M6 11h3M15.5 10h.01M17.5 12h.01',
    offline: 'M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.2-2.8M14.6 10.4A10 10 0 0 1 19 13M2 9a15 15 0 0 1 4.2-2.7M10.7 5.1A15 15 0 0 1 22 9M12 20h.01',
};

export default function Icon({ name, className = '' }) {
    return (
        <svg className={`icon ${className}`} viewBox="0 0 24 24" aria-hidden="true">
            <path d={PATHS[name]} />
        </svg>
    );
}
