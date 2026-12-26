import React, { useState } from 'react';
import useTimeline from '../game/useTimeline';
import lake from '../lake/engine';
import Players from '../lake/Players';
import useMood from '../lake/useMood';
import TopBar from './TopBar';
import './Countdown.css';

const STEPS = ['3', '2', '1', 'Go']; // a second each, then the server deals the roles (COUNTDOWN_MS)

export default function Countdown() {
    const [step, setStep] = useState(0);
    useMood('dawn');

    useTimeline((at) => {
        STEPS.forEach((_, i) => at(i * 1000, () => {
            setStep(i);
            lake.ring(lake.middle, 1.3 + i * 0.3);
            if (i === STEPS.length - 1) lake.flood('day', lake.middle);
        }));
    });

    return (
        <main className="scene countdown">
            <TopBar quiet />
            <Players crown={null} center={{ width: 130, height: 101 }}>
                <b className={`pop ${STEPS[step] === 'Go' ? 'word' : ''}`} key={step} role="status">{STEPS[step]}</b>
            </Players>
        </main>
    );
}
