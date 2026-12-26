import React, { useEffect, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { needsTwoFails } from '../game/rules';
import { capital, people } from '../game/words';
import Card from '../lake/Card';
import lake from '../lake/engine';
import Players from '../lake/Players';
import useMood from '../lake/useMood';
import Absent from './Absent';
import Bored from './Bored';
import QuestPath from './QuestPath';
import TopBar from './TopBar';
import './QuestPhase.css';

const SINK_MS = 650; // how long our own card takes to go under

export default function QuestPhase() {
    const { isOnQuestTeam, acted } = useGame();
    const [sinking, setSinking] = useState(false);
    useMood('night');

    useEffect(() => {
        if (!sinking) return undefined;
        const timer = setTimeout(() => setSinking(false), SINK_MS);
        return () => clearTimeout(timer);
    }, [sinking]);

    if (isOnQuestTeam && (!acted || sinking)) return <Hand sinking={sinking} onPlay={() => setSinking(true)} />;
    return <Waiting />;
}

// Everybody sees the same two cards. A glance at your phone must not tell which side you are on.
function Hand({ sinking, onPlay }) {
    const { roleInfo, playerCount, currentQuestIndex, submitQuestAction } = useGame();
    const [chosen, setChosen] = useState(null);
    const [refused, setRefused] = useState(false);
    const cards = useRef({});

    const choose = (card) => {
        const allowed = card === 'success' || roleInfo?.team === 'evil';
        setRefused(!allowed);
        if (!allowed) return;
        setChosen(card);
        lake.ring(cards.current[card], 1);
    };
    const play = () => {
        onPlay();
        submitQuestAction(chosen);
        lake.ring(cards.current[chosen], 1.6);
    };

    let hint = 'Nobody will see which one was yours.';
    if (refused) hint = 'You are Good, so you can only play Success.';
    else if (needsTwoFails(currentQuestIndex, playerCount)) hint = 'It takes two Fails to sink this quest.';

    return (
        <main className={`scene hand-scene ${sinking ? 'sinking' : ''}`}>
            <TopBar />
            <div className="ask">
                <h2>Play your card in secret</h2>
                <p role="status">{hint}</p>
            </div>
            <div className={`hand ${chosen ? 'chosen' : ''}`}>
                {['success', 'fail'].map((card) => (
                    <button
                        key={card}
                        type="button"
                        ref={(element) => { cards.current[card] = element; }}
                        className={chosen === card ? 'up' : ''}
                        aria-pressed={chosen === card}
                        disabled={sinking}
                        onClick={() => choose(card)}
                    >
                        <Card kind={card} />
                        <b>{capital(card)}</b>
                    </button>
                ))}
            </div>
            <div className="end">
                <button type="button" className="btn" disabled={!chosen || sinking} onClick={play}>
                    {chosen ? `Play ${capital(chosen)}` : 'Choose a card'}
                </button>
            </div>
        </main>
    );
}

function Waiting() {
    const { players, playerId, proposedTeam, questSubmittedCount, isOnQuestTeam } = useGame();
    useEffect(() => {
        if (questSubmittedCount) lake.ring(lake.middle, 0.8);
    }, [questSubmittedCount]);

    const team = players.filter((p) => proposedTeam.includes(p.id));
    const cards = team.length > 1 ? 'play their cards' : 'plays a card';
    return (
        <main className="scene">
            <TopBar />
            <QuestPath />
            <div className="ask">
                <h2>{isOnQuestTeam ? 'Your card is played' : 'The team is on the quest'}</h2>
                <p>{isOnQuestTeam ? 'Waiting for the rest of the team.' : `${capital(people(team, playerId))} ${cards} in secret.`}</p>
            </div>
            <Players team={proposedTeam} />
            <div className="end">
                {questSubmittedCount !== null && <p role="status">{questSubmittedCount} of {proposedTeam.length} cards played</p>}
                <Absent />
                <Bored />
            </div>
        </main>
    );
}
