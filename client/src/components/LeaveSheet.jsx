import React from 'react';
import { useGame } from '../context/GameContext';
import { MIN_PLAYERS } from '../game/rules';
import Sheet from './Sheet';

export default function LeaveSheet({ onClose }) {
    const { phase, players, roomCode, isHost, leaveRoom, endGame } = useGame();
    const midGame = phase !== 'LOBBY' && phase !== 'GAME_OVER';
    const ends = phase !== 'ASSASSINATION' && players.length <= MIN_PLAYERS;
    return (
        <Sheet label="Leave" onClose={onClose} closeText={null}>
            {(close) => (
                <>
                    <h2>{midGame ? 'Leave this game?' : 'Leave this room?'}</h2>
                    <p>
                        {!midGame && `You can come back with the code ${roomCode}.`}
                        {midGame && (ends
                            ? `Avalon needs ${MIN_PLAYERS} players, so the game ends for everyone if you leave.`
                            : 'The others go on without you, and you can’t get back in until this game is over.')}
                    </p>
                    <div className="sheet-pair">
                        <button type="button" className="btn red" onClick={leaveRoom}>Leave</button>
                        <button type="button" className="btn" onClick={close}>Stay</button>
                    </div>
                    {midGame && isHost && (
                        <button type="button" className="btn quiet" onClick={endGame}>End the game for everyone</button>
                    )}
                </>
            )}
        </Sheet>
    );
}
