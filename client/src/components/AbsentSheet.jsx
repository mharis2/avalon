import React from 'react';
import { useGame } from '../context/GameContext';
import { MIN_PLAYERS } from '../game/rules';
import { list } from '../game/words';
import Sheet from './Sheet';

// For the host: give up the seat of someone who is offline, so the others don't have to wait
export default function AbsentSheet({ onClose }) {
    const { players, phase, removePlayer } = useGame();
    const away = players.filter((p) => p.missing);

    let what = 'A team that still needs them is called off, and the crown moves on.';
    if (phase === 'ASSASSINATION') what = 'If they are the Assassin, Good wins.';
    else if (players.length <= MIN_PLAYERS) what = `Avalon needs ${MIN_PLAYERS} players, so the game ends for everyone.`;
    else if (phase === 'ROLE_REVEAL') what = 'The roles are dealt again for the rest of you.';

    return (
        <Sheet label="Go on without them" onClose={onClose} closeText={null}>
            {(close) => (
                <>
                    <h2>{away.length ? `Go on without ${list(away.map((p) => p.name))}?` : 'Everyone is back'}</h2>
                    {away.length > 0 && <p>They lose their seat for this game. {what}</p>}
                    <div className="sheet-list">
                        {away.map(({ id, name }) => (
                            <button key={id} type="button" className="btn red" onClick={() => { removePlayer(id); close(); }}>Go on without {name}</button>
                        ))}
                        <button type="button" className="btn" onClick={close}>{away.length ? 'Keep waiting' : 'Close'}</button>
                    </div>
                </>
            )}
        </Sheet>
    );
}
