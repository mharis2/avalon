import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { ROLES, WIN_REASONS } from '../game/rules';
import useTimeline from '../game/useTimeline';
import lake from '../lake/engine';
import Figure, { Sword } from '../lake/Figure';
import Players from '../lake/Players';
import useMood from '../lake/useMood';
import Bored from './Bored';
import TopBar from './TopBar';
import './GameOver.css';

export default function GameOver() {
    const { players, hostId, isHost, winner, winReason, fullReveal, restartGame, returnToLobby } = useGame();
    const [opened, setOpened] = useState(0);
    const good = winner === 'good';
    useMood(good ? 'gold' : 'blood');

    // Everyone's role comes up, one after the other
    useTimeline((at) => players.forEach(({ id }, i) => at(250 + i * 120, () => {
        setOpened(i + 1);
        lake.ring(id, 0.5);
    })));

    const show = ({ id }, i) => {
        const role = fullReveal?.roleAssignments[id];
        if (!role || i >= opened) return {};
        return {
            color: role.team === 'good' ? '#1f86d6' : '#8c1747',
            inside: <Figure role={role.key} />,
            note: ROLES[role.key].short || ROLES[role.key].name,
            className: 'known',
        };
    };

    return (
        <main className="scene game-over">
            <TopBar />
            <div className="ask" role="status">
                <h1>{good ? 'Good wins' : 'Evil wins'}</h1>
                <p>{WIN_REASONS[winReason]}</p>
            </div>
            <Players tall crown={null} show={show} center={{ width: 82, height: 164 }}>
                <div className="trophy">{good ? <Sword colors={{ c: '#1f86d6' }} /> : <Sword broken />}</div>
            </Players>
            <div className={`end ${isHost ? 'two' : ''}`}>
                {isHost ? (
                    <>
                        <button type="button" className="btn" onClick={restartGame}>Play again</button>
                        <button type="button" className="btn quiet" onClick={returnToLobby}>Back to lobby</button>
                    </>
                ) : (
                    <>
                        <p>Waiting for {players.find((p) => p.id === hostId)?.name} to start the next game</p>
                        <Bored />
                    </>
                )}
            </div>
        </main>
    );
}
