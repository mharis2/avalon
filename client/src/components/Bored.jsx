import React from 'react';
import { useGame } from '../context/GameContext';
import { useOpen } from './Shell';

// For everyone who has nothing to do but wait
export default function Bored() {
    const { miniGameEnabled } = useGame();
    const open = useOpen();
    if (!miniGameEnabled) return null;
    return <button type="button" className="btn quiet small" onClick={() => open('brainrot')}>Bored? Play Brainrot</button>;
}
