import React, { useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { titled } from '../game/rules';
import Card from '../lake/Card';
import lake from '../lake/engine';
import useMood from '../lake/useMood';
import Absent from './Absent';
import Bored from './Bored';
import RoleText from './RoleText';
import TopBar from './TopBar';
import './RoleReveal.css';

export default function RoleReveal() {
    const { roleInfo, players, readyCount, acted, playerReady } = useGame();
    const [open, setOpen] = useState(false);
    const [seen, setSeen] = useState(false);
    const mirror = useRef(null);
    useMood('night');

    if (!roleInfo) return null;

    const turn = () => {
        setOpen(!open);
        setSeen(true);
        lake.ring(mirror.current, 1.3);
    };
    const ready = () => {
        setOpen(false); // so nobody reads it while we wait
        playerReady();
    };

    return (
        <main className="scene role">
            <TopBar />
            <button type="button" className="mirror" ref={mirror} onClick={turn} aria-label={open ? 'Hide your role' : 'Show your role'}>
                <Card kind={open ? roleInfo.roleKey : 'back'} />
            </button>
            <div className="end">
                <div className="ask" role="status" key={open}>
                    {open ? (
                        <>
                            <h2>You are {titled(roleInfo.roleKey)}</h2>
                            <RoleText />
                        </>
                    ) : (
                        <>
                            <h2>{seen ? 'Your secret is safe' : 'Look into the water'}</h2>
                            <p>{seen ? 'Tap the mirror to see your role again.' : 'Make sure nobody is watching, then tap the mirror.'}</p>
                        </>
                    )}
                </div>
                {acted ? (
                    <>
                        <p>{readyCount === null ? 'Waiting for the others' : `${readyCount} of ${players.length} are ready`}</p>
                        <Absent />
                        <Bored />
                    </>
                ) : (
                    <button type="button" className="btn" disabled={!seen} onClick={ready}>I know my role</button>
                )}
            </div>
        </main>
    );
}
