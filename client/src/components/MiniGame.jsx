import React, { useEffect, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import useTurn from '../game/useTurn';
import lake from '../lake/engine';
import { buzz } from '../lake/shared';
import Sheet from './Sheet';
import SkullDodge, { HEIGHT, WIDTH } from './skullDodge';
import './MiniGame.css';

const run = new SkullDodge(); // stays when the sheet closes, so you can go on where you were

const look = () => ({ stage: run.stage, score: run.score, best: run.best, isBest: run.isBest });

export default function MiniGame({ onClose }) {
    const { isHost, miniGameEnabled, toggleMiniGame } = useGame();
    return (
        <Sheet label="Brainrot" onClose={onClose}>
            {(close) => (
                <div className={`brainrot ${isHost ? 'hosted' : ''}`}>
                    {miniGameEnabled ? <Game onTurn={close} /> : (
                        <>
                            <h2>Brainrot is off</h2>
                            <p>Nobody in this room can play it while they wait.</p>
                        </>
                    )}
                    {isHost && (
                        <button type="button" className="btn quiet small" onClick={toggleMiniGame}>
                            {miniGameEnabled ? 'Switch it off for everyone' : 'Switch it on for everyone'}
                        </button>
                    )}
                </div>
            )}
        </Sheet>
    );
}

function Game({ onTurn }) {
    const { connected } = useGame();
    const [{ stage, score, best, isBest }, setView] = useState(look);
    const canvas = useRef(null);

    // Avalon goes on underneath. When it needs you, the game stops and says so
    const turn = useTurn();
    useEffect(() => {
        if (!turn) return;
        run.pause();
        buzz(80);
    }, [turn]);

    useEffect(() => {
        const picture = canvas.current;
        const c = picture.getContext('2d', { alpha: false });
        const size = new ResizeObserver(() => {
            const scale = (picture.clientWidth / WIDTH) * Math.min(3, window.devicePixelRatio || 1);
            if (!scale) return; // it is being closed
            picture.width = Math.round(WIDTH * scale);
            picture.height = Math.round(HEIGHT * scale);
            c.setTransform(scale, 0, 0, scale, 0, 0);
            run.draw(c);
        });
        size.observe(picture);

        let last = performance.now();
        let shown = '';
        let request = requestAnimationFrame(function frame(now) {
            request = requestAnimationFrame(frame);
            run.advance(Math.min(0.1, Math.max(0, now - last) / 1000));
            last = now;
            if (!run.still) run.draw(c);
            // React only has to know when a word or a number changes
            const next = `${run.stage} ${run.score}`;
            if (next !== shown) setView(look());
            shown = next;
        });

        const hidden = () => document.hidden && run.pause();
        document.addEventListener('visibilitychange', hidden);
        lake.rest(true);
        return () => {
            size.disconnect();
            cancelAnimationFrame(request);
            document.removeEventListener('visibilitychange', hidden);
            lake.rest(false);
            run.pause();
        };
    }, []);

    const press = (e) => {
        if (![' ', 'Enter', 'ArrowUp'].includes(e.key)) return;
        e.preventDefault();
        if (!e.repeat) run.tap();
    };

    return (
        <>
            <div className="brainrot-head">
                {!connected ? <p role="status">Connection lost. Trying to get you back in</p>
                    : turn ? <button type="button" className="btn small turn" onClick={onTurn}>Your turn: {turn}</button>
                        : <><h2>Skull Dodge</h2>{best > 0 && <span>Best {best}</span>}</>}
            </div>
            <button
                type="button"
                data-focus
                className={`brainrot-screen ${stage}`}
                aria-label="Skull Dodge. Tap, or press the space bar, to fly"
                onPointerDown={(e) => e.button === 0 && run.tap()}
                onKeyDown={press}
            >
                <canvas ref={canvas} />
                {stage === 'playing' && <b className="brainrot-score">{score}</b>}
                {stage === 'ready' && <span className="brainrot-words"><b>Tap to fly</b>You will be told when it is your turn</span>}
                {stage === 'paused' && (
                    <span className="brainrot-words">
                        <b>{turn ? 'Your turn' : `Paused at ${score}`}</b>
                        {turn ? `Everybody is waiting for you to ${turn}` : 'Tap to go on'}
                    </span>
                )}
                {stage === 'over' && (
                    <span className="brainrot-words">
                        <strong>WASTED</strong>
                        <b>{score}</b>
                        {isBest ? 'Your best so far' : `Your best is ${best}`}
                        <br />
                        Tap to try again
                    </span>
                )}
            </button>
        </>
    );
}
