import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { titled } from '../game/rules';
import useTimeline, { HEARTBEATS } from '../game/useTimeline';
import lake from '../lake/engine';
import Figure, { Sword } from '../lake/Figure';
import Needle from '../lake/needle';
import Players from '../lake/Players';
import { buzz } from '../lake/shared';
import useMood from '../lake/useMood';
import Absent from './Absent';
import Bored from './Bored';
import TopBar from './TopBar';
import './Assassination.css';

// The strike plays on this phone only. The game is already over on the server.
const STAB = 900; // until then the sword swings to the one who was chosen
const TRUTH = 2700;
const END = 5000;

export default function Assassination() {
    const { players, playerId, roleInfo, fullReveal, showingResult, assassinationResult, acted, assassinate, clearShowingResult } = useGame();
    const [chosen, setChosen] = useState(null);
    const [stage, setStage] = useState('choose'); // 'choose' | 'aim' | 'stab' | 'truth'
    const needle = useRef(null);
    useMood('dusk');

    const sword = useCallback((element) => {
        if (element) needle.current = new Needle(element);
    }, []);
    useLayoutEffect(() => lake.add(needle.current), []);

    const isAssassin = roleInfo?.roleKey === 'assassin';
    const allies = isAssassin ? roleInfo.knownPlayers.map((p) => p.id) : [];
    const result = showingResult === 'strike' ? assassinationResult : null;
    const target = result ? result.targetId : players.find((p) => p.id === chosen)?.id;
    const role = result && fullReveal?.roleAssignments[result.targetId];

    useTimeline((at) => {
        setStage('aim');
        at(STAB, () => setStage('stab'));
        at(STAB + 260, () => {
            lake.ring(target, 2.2);
            lake.burst(target, { count: 30, colors: ['#ffd9bd', '#ffffff', '#ff8a6b'], speed: 520, size: [4, 10] });
        });
        HEARTBEATS.slice(2).forEach((ms, i) => at(ms, () => {
            lake.ring(target, 0.8 + i * 0.25);
            buzz(30 + i * 5);
        }));
        at(TRUTH, () => {
            setStage('truth');
            lake.flood(result.merlinKilled ? 'blood' : 'gold', target);
            lake.ring(target, 2);
        });
        at(END, clearShowingResult);
    }, Boolean(result));

    const pick = (id) => {
        setChosen(id);
        lake.ring(id, 1);
    };

    const truth = stage === 'truth';
    const show = ({ id }) => {
        if (truth) {
            if (id !== target) return { scale: 0.69 };
            return { color: role.team === 'good' ? '#1f86d6' : '#8c1747', inside: <Figure role={role.key} />, className: 'face truth', large: true };
        }
        if (id === target) return { scale: stage === 'stab' ? 0.83 : 1.2, className: 'target' };
        return { scale: target ? 0.93 : 1, ...(allies.includes(id) && { note: 'Evil', className: 'ally' }) };
    };
    const laySword = ({ x, y, r, seatOf }) => {
        const rim = Math.min(...players.map(({ id }) => Math.hypot(seatOf(id).x - x, seatOf(id).y - y)));
        if (!truth) needle.current.lay({ x, y }, target && seatOf(target), rim - r);
    };

    let title = 'The Assassin is choosing';
    let text = 'Good has won three quests. But if the Assassin finds Merlin now, Evil wins.';
    if (truth) {
        title = result.merlinKilled ? 'It was Merlin' : 'Not Merlin';
        text = `${result.targetId === playerId ? 'You were' : `${result.targetName} was`} ${titled(role.key)}.`;
    } else if (result) {
        title = 'Was it Merlin?';
        text = result.targetId === playerId ? 'The Assassin chose you.' : `The Assassin chose ${result.targetName}.`;
    } else if (isAssassin) {
        title = 'Which one is Merlin?';
        text = 'Good has won three quests. Strike Merlin and Evil wins after all.';
    }

    return (
        <main className="scene assassination">
            <TopBar quiet={Boolean(result)} />
            <div className="ask" role="status">
                <h2 className={truth ? 'pop' : ''} key={title}>{title}</h2>
                <p>{text}</p>
            </div>
            {/* Before the players, so it is there when they are first seated and it gets its place */}
            <div className={`needle ${stage}`} ref={sword}><Sword colors={{ a: '#701144' }} /></div>
            <Players
                tall
                crown={null}
                team={truth ? [target] : undefined}
                onPick={isAssassin && !acted && !result ? pick : undefined}
                canPick={(p) => p.id !== playerId && !allies.includes(p.id)}
                show={show}
                onArrange={laySword}
            />
            <div className="end">
                {!result && isAssassin && (
                    <button type="button" className="btn red" disabled={!target || acted} onClick={() => assassinate(target)}>
                        {target ? `Strike ${players.find((p) => p.id === target).name}` : 'Tap a player'}
                    </button>
                )}
                {!result && !isAssassin && (
                    <>
                        <Absent />
                        <Bored />
                    </>
                )}
            </div>
        </main>
    );
}
