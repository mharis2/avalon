import React, { useEffect } from 'react';
import { useGame } from '../context/GameContext';
import { people } from '../game/words';
import lake from '../lake/engine';
import Players from '../lake/Players';
import useMood from '../lake/useMood';
import Absent from './Absent';
import Bored from './Bored';
import Icon from './Icon';
import QuestPath from './QuestPath';
import Rejections from './Rejections';
import TopBar from './TopBar';
import './VotingPhase.css';

export default function VotingPhase() {
    const { players, playerId, proposedTeam, currentLeader, isLeader, votedCount, acted, submitVote } = useGame();
    useMood('day');
    useEffect(() => {
        if (votedCount > 1) lake.ring(lake.middle, 0.35);
    }, [votedCount]);

    const names = people(players.filter((p) => proposedTeam.includes(p.id)), playerId);
    const short = names.length < 36;

    return (
        <main className="scene">
            <TopBar />
            <QuestPath />
            <div className="ask">
                <h2>{short ? `Send ${names}?` : 'Send this team?'}</h2>
                <p>{!short && `${names}. `}{isLeader ? 'You picked this team.' : `${currentLeader?.name} picked this team.`}</p>
            </div>
            <Players team={proposedTeam} />
            <div className="end">
                {acted || isLeader ? (
                    <>
                        <p className="sealed" role="status">
                            {isLeader
                                ? 'It is your team, so your vote is approve.'
                                : 'Your vote is under the surface until everyone has voted.'}
                        </p>
                        <Absent />
                        <Bored />
                    </>
                ) : (
                    <div className="ballot">
                        <button type="button" className="yes" onClick={() => submitVote('approve')}><Icon name="check" /><span>Approve</span></button>
                        <button type="button" className="no" onClick={() => submitVote('reject')}><Icon name="cross" /><span>Reject</span></button>
                    </div>
                )}
                <div className="counts">
                    {votedCount !== null && <p>{votedCount} of {players.length} have voted</p>}
                    <Rejections />
                </div>
            </div>
        </main>
    );
}
