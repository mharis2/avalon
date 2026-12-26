import React, { useEffect, useRef, useState } from 'react';
import Bored from '../components/Bored';
import TopBar from '../components/TopBar';
import { useGame } from '../context/GameContext';
import { MAX_PLAYERS, MIN_PLAYERS, OPTIONAL_ROLES, ROLES, SIDES } from '../game/rules';
import lake from '../lake/engine';
import Figure from '../lake/Figure';
import Players from '../lake/Players';
import useMood from '../lake/useMood';
import './Lobby.css';

const HINTS = {
    merlin: 'Merlin knows who is Evil, except Mordred. Always comes with the Assassin.',
    percival: 'Percival sees Merlin and Morgana, but not which is which.',
    assassin: 'The Assassin can strike Merlin if Good wins. Always comes with Merlin.',
    morgana: 'Morgana looks like Merlin to Percival. Always comes with Percival.',
    mordred: 'Mordred is Evil, but hidden from Merlin.',
    oberon: 'Oberon is Evil, but does not know the others, and they do not know Oberon.',
};

async function copy(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        // Browsers only offer the clipboard on https. This older way also works on a home network
        const box = document.createElement('textarea');
        box.value = text;
        document.body.append(box);
        box.select();
        const done = document.execCommand('copy');
        box.remove();
        return done;
    }
}

// Turns something on for a moment
function useFlash(ms) {
    const [value, setValue] = useState(null);
    useEffect(() => {
        if (value === null) return undefined;
        const timer = setTimeout(() => setValue(null), ms);
        return () => clearTimeout(timer);
    }, [value, ms]);
    return [value, setValue];
}

export default function Lobby() {
    const { players, hostId, isHost, roomCode, enabledRoles, toggleRole, startGame } = useGame();
    const [copied, setCopied] = useFlash(2500);
    const [hint, setHint] = useFlash(6000);
    useMood('dawn');

    const count = players.length;
    const last = useRef(count);
    useEffect(() => {
        if (count > last.current) lake.ring(lake.middle, 0.9);
        last.current = count;
    }, [count]);

    const [good, evil] = SIDES[count] || [];
    const evilChosen = OPTIONAL_ROLES.filter((key) => enabledRoles[key] && ROLES[key].team === 'evil').length;
    const tooFew = count < MIN_PLAYERS;
    const tooManyEvil = !tooFew && evilChosen > evil;

    const tapCode = async () => setCopied((await copy(roomCode)) ? 'Copied' : 'Copying did not work, so read it out');
    const tapRole = (key) => {
        setHint(key);
        if (isHost) toggleRole(key);
    };

    let note;
    if (hint) note = HINTS[hint];
    else if (tooFew) note = `Avalon needs at least ${MIN_PLAYERS} players. Tap a character to see what it does.`;
    else if (tooManyEvil) note = `With ${count} players only ${evil} are Evil, and ${evilChosen} Evil characters are on. Switch ${evilChosen - evil} off.`;
    else note = <><b>{good} Good and {evil} Evil</b> {isHost ? 'Tap a character to switch it on or off.' : 'Tap a character to see what it does.'}</>;

    return (
        <main className="scene lobby">
            <TopBar />
            <button type="button" className="room-code" onClick={tapCode} aria-label={`Room code ${[...roomCode].join(' ')}. Tap to copy`}>
                <b>{roomCode}</b>
                <small role="status">{copied || 'Tap to copy the room code'}</small>
            </button>
            <Players crown={null} center={{ width: 78, height: 74 }}>
                <b>{count}</b>
                of {MAX_PLAYERS} here
            </Players>
            <div className="end">
                <div className="roles">
                    {OPTIONAL_ROLES.map((key) => {
                        const on = Boolean(enabledRoles[key]);
                        const { name, team } = ROLES[key];
                        return (
                            <button
                                key={key}
                                type="button"
                                className={`${team} ${on ? 'on' : ''}`}
                                aria-pressed={isHost ? on : undefined}
                                aria-label={`${name}, ${on ? 'in the game' : 'not in the game'}`}
                                onClick={() => tapRole(key)}
                            >
                                <span className="face"><Figure role={key} /></span>
                                {name}
                            </button>
                        );
                    })}
                </div>
                <p className={`note ${tooManyEvil && !hint ? 'warning' : ''}`} role="status">{note}</p>
                {isHost ? (
                    <button type="button" className="btn" disabled={tooFew || tooManyEvil} onClick={startGame}>
                        {tooFew ? `Need ${MIN_PLAYERS - count} more` : tooManyEvil ? 'Too many Evil characters' : 'Start game'}
                    </button>
                ) : (
                    <>
                        <p className="waiting">Waiting for {players.find((p) => p.id === hostId)?.name} to start</p>
                        <Bored />
                    </>
                )}
            </div>
        </main>
    );
}
