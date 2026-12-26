import React, { useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import useTimeline, { HEARTBEATS } from '../game/useTimeline';
import { capital } from '../game/words';
import Card from '../lake/Card';
import lake from '../lake/engine';
import { buzz, calm } from '../lake/shared';
import useMood from '../lake/useMood';
import Icon from './Icon';
import QuestPath from './QuestPath';
import './QuestReveal.css';

// The server waits exactly this long before it moves on (resolveQuestAndBroadcast), so change both together
const FACE_DOWN = 1200;
const LAST_FACE_DOWN = 2500;
const FACE_UP = 1500;

const LANDS = 430; // after it started to fall
const SPLASHES = 160; // after it turned over
const PUT_AWAY = 1080; // after it turned over

const GOLD = '255, 205, 80';
const RED = '255, 70, 80';

export default function QuestReveal() {
    const { currentQuestReveal, questResults } = useGame();
    const { actions, result } = currentQuestReveal;
    const number = questResults.length; // this result is already in the list
    const [current, setCurrent] = useState(0);
    const [stage, setStage] = useState('down'); // 'down' | 'up' | 'away'
    const [done, setDone] = useState(false);
    const card = useRef(null);
    const place = useRef(null);
    useMood('night');

    useTimeline((at) => {
        let time = 0;
        actions.forEach((action, i) => {
            const last = i === actions.length - 1;
            const wait = last ? LAST_FACE_DOWN : FACE_DOWN;
            const passed = action === 'success';

            at(time, () => {
                setCurrent(i);
                setStage('down');
                lake.flood('night');
            });
            at(time + LANDS, () => lake.ring(place.current, 1.2));

            // The last card flickers gold and red in the same way whatever it is, so it never gives itself away
            if (last) {
                HEARTBEATS.forEach((ms, beat) => at(time + ms, () => {
                    card.current.beat(beat % 2 ? RED : GOLD, 0.1 + beat * 0.05);
                    lake.ring(place.current, 0.8 + beat * 0.22);
                    buzz(25 + beat * 5);
                    if (!calm.matches) place.current.animate({ scale: [1, 1.06, 1] }, { duration: 340, easing: 'ease-out' });
                }));
            }

            at(time + wait, () => {
                setStage('up');
                lake.flood(passed ? 'gold' : 'blood', place.current);
                lake.ring(place.current, 2);
            });
            at(time + wait + SPLASHES, () => lake.burst(place.current, passed
                ? { count: 44, colors: ['#ffffff', '#fff3b8', '#ffc63d'], speed: 620, size: [5, 11], spread: 120 }
                : { count: 60, colors: ['#7d0b32', '#c3174a', '#3c0524', '#ff5d55'], speed: 760, size: [6, 16], spread: 120 }));
            at(time + wait + PUT_AWAY, () => setStage('away'));
            time += wait + FACE_UP;
        });
        at(time, () => {
            setDone(true);
            lake.flood(result.passed ? 'gold' : 'blood');
        });
    });

    if (done) return <Result result={result} number={number} />;

    const last = current === actions.length - 1;
    const action = actions[current];
    const passed = action === 'success';
    return (
        <main className={`scene reveal ${last ? 'last' : ''}`}>
            <div className="ask" role="status">
                <h2>{last ? 'The last card' : `Card ${current + 1} of ${actions.length}`}</h2>
                <p>
                    {stage === 'down'
                        ? `Quest ${number}${result.requiresTwoFails ? ' takes two Fails to sink' : ''}`
                        : <b className="pop" key={current}>{capital(action)}</b>}
                </p>
            </div>
            <div className="stage">
                <div className={`falling ${stage} ${stage === 'down' ? '' : action}`} key={current} ref={place}>
                    <Card ref={card} kind={stage === 'down' ? 'back' : action} label={stage === 'down' ? 'A card, face down' : capital(action)} />
                </div>
            </div>
            <ol className="tray" aria-hidden="true">
                {actions.map((played, i) => {
                    const open = i < current || (i === current && stage === 'away');
                    return <li key={i} className={open ? played : ''}>{open && <Icon name={played === 'success' ? 'check' : 'cross'} />}</li>;
                })}
            </ol>
        </main>
    );
}

function Result({ result, number }) {
    const { questResults } = useGame();
    const path = useRef(null);
    const good = questResults.filter((quest) => quest.passed).length;

    useTimeline((at) => {
        [0, 260, 520].forEach((ms, i) => at(ms, () => lake.ring(path.current.querySelector('.fresh'), 1.6 - i * 0.4)));
    });

    let next = null;
    if (result.goToAssassination) next = 'But the Assassin still gets one strike at Merlin.';
    else if (result.passed && result.failCount) next = 'One Fail was not enough to sink it.';

    return (
        <main className="scene result">
            <div role="status">
                <h1 className="pop">Quest&nbsp;{number} {result.passed ? 'succeeded' : 'failed'}</h1>
                <p>{result.successCount} Success, {result.failCount} Fail</p>
            </div>
            <div ref={path}><QuestPath fresh={number - 1} /></div>
            <p className="score">Good <b>{good}</b> Evil <b>{questResults.length - good}</b></p>
            {next && <p className="next">{next}</p>}
        </main>
    );
}
