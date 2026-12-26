import React from 'react';
import { useGame } from '../context/GameContext';

// Five rejected teams in a row and Evil wins
export default function Rejections({ count }) {
    const { rejectionTrack, maxRejections } = useGame();
    const rejected = count ?? rejectionTrack;
    const text = rejected === 0 ? 'No rejections yet'
        : rejected === maxRejections - 1 ? 'One more and Evil wins'
            : `${rejected} of ${maxRejections} rejected in a row`;
    return (
        <p className="rejections" aria-label={`${rejected} of ${maxRejections} teams rejected in a row`}>
            {Array.from({ length: maxRejections }, (_, i) => <i key={i} className={i < rejected ? 'on' : ''} />)}
            <span>{text}</span>
        </p>
    );
}
