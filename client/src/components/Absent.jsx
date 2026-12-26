import React from 'react';
import { useGame } from '../context/GameContext';
import { list } from '../game/words';
import { useOpen } from './Shell';

// Says who the game is waiting for when they have lost their connection. The host can go on without them
export default function Absent() {
    const { players, phase, isHost } = useGame();
    const open = useOpen();
    const names = players.filter((p) => p.missing).map((p) => p.name);
    if (!names.length) return null;
    return (
        <div className="absent">
            <p>
                {list(names)} {names.length > 1 ? 'are' : 'is'} offline.
                {phase !== 'ASSASSINATION' && ' The game waits for them.'}
            </p>
            {isHost && <button type="button" onClick={() => open('absent')}>Go on without them</button>}
        </div>
    );
}
