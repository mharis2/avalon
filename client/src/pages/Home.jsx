import React, { useLayoutEffect, useRef, useState } from 'react';
import TopBar from '../components/TopBar';
import { useGame } from '../context/GameContext';
import { MAX_PLAYERS, MIN_PLAYERS } from '../game/rules';
import lake from '../lake/engine';
import Island from '../lake/island';
import useMood from '../lake/useMood';
import './Home.css';

export default function Home() {
    const { connected, rejoining, createRoom, joinRoom } = useGame();
    const [mode, setMode] = useState(null); // 'create' | 'join'
    const [name, setName] = useState('');
    const [code, setCode] = useState('');
    const [error, setError] = useState('');
    const [waiting, setWaiting] = useState(false);
    const island = useRef(null);
    useMood('dawn');
    useLayoutEffect(() => lake.add(new Island(island.current)), []);

    const joining = mode === 'join';

    const submit = (e) => {
        e.preventDefault();
        if (!name.trim()) return setError('Enter your name first.');
        if (joining && code.trim().length < 6) return setError('A room code has 6 characters.');
        setError('');
        setWaiting(true);
        const fail = (text) => {
            setWaiting(false);
            setError(text);
        };
        if (joining) joinRoom(code.trim(), name.trim(), fail);
        else createRoom(name.trim(), fail);
    };
    const back = () => {
        setMode(null);
        setError('');
    };

    return (
        <main className={`scene home ${mode ? 'form' : ''}`}>
            <canvas className="island" ref={island} aria-hidden="true" />
            <TopBar />
            <h1>Avalon</h1>

            {mode && (
                <form onSubmit={submit}>
                    <label>
                        Your name
                        <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            maxLength={20}
                            autoComplete="nickname"
                            autoFocus
                        />
                    </label>
                    {joining && (
                        <label>
                            Room code
                            <input
                                className="code"
                                value={code}
                                onChange={(e) => setCode(e.target.value.toUpperCase())}
                                maxLength={6}
                                autoComplete="off"
                                autoCapitalize="characters"
                                spellCheck="false"
                            />
                        </label>
                    )}
                    {error && <p className="error" role="alert">{error}</p>}
                    <button type="submit" className="btn" disabled={waiting}>
                        {waiting ? (connected ? 'One moment' : 'Connecting') : joining ? 'Join game' : 'Create game'}
                    </button>
                    <button type="button" className="btn quiet small" onClick={back}>Back</button>
                </form>
            )}

            {!mode && (
                <div className="end">
                    {rejoining ? <p className="lead" role="status">Finding your seat again</p> : (
                        <>
                            <p className="lead">A game of hidden loyalty for {MIN_PLAYERS}&nbsp;to&nbsp;{MAX_PLAYERS}&nbsp;players</p>
                            <button type="button" className="btn" onClick={() => setMode('create')}>Create game</button>
                            <button type="button" className="btn quiet" onClick={() => setMode('join')}>Join game</button>
                        </>
                    )}
                </div>
            )}
        </main>
    );
}
