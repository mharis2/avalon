import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import useTimeline from '../game/useTimeline';
import lake from '../lake/engine';
import Players from '../lake/Players';
import useMood from '../lake/useMood';
import Icon from './Icon';
import QuestPath from './QuestPath';
import Rejections from './Rejections';
import TopBar from './TopBar';
import './VoteResult.css';

// The server shows this for 4 seconds (VOTE_RESULT_DELAY)
const FIRST_VOTE = 400;
const ALL_VOTES = 1500;
const VERDICT = 2050;

/*
 * The votes come up one by one, around the ring from the leader. The state from the server is already one step
 * ahead: after a rejected team it names the next leader. That would give the result away, so until the verdict
 * everything here comes from the last entry of the vote history.
 */
export default function VoteResult() {
    const { players, currentLeader, voteHistory, voteResult, rejectionTrack } = useGame();
    const [opened, setOpened] = useState([]);
    const [verdict, setVerdict] = useState(false);
    useMood('night');

    const { votes, team, leader, approved } = voteHistory[voteHistory.length - 1];
    const first = Math.max(0, players.findIndex((p) => p.id === leader.id));
    const voters = [...players.slice(first), ...players.slice(0, first)].filter((p) => votes[p.id]);

    useTimeline((at) => {
        voters.forEach(({ id }, i) => at(FIRST_VOTE + (i * ALL_VOTES) / voters.length, () => {
            setOpened((now) => [...now, id]);
            lake.ring(id, 0.6);
        }));
        at(VERDICT, () => {
            setVerdict(true);
            lake.flood(approved ? 'gold' : 'blood', lake.middle);
            lake.ring(lake.middle, 1.5);
        });
    });

    const show = ({ id }) => {
        if (!opened.includes(id)) return {};
        const yes = votes[id] === 'approve';
        return {
            color: yes ? '#ffc63d' : '#c3174a',
            inside: <Icon name={yes ? 'check' : 'cross'} />,
            about: yes ? 'approved' : 'rejected',
            className: 'voted',
        };
    };
    const count = (vote) => opened.filter((id) => votes[id] === vote).length;

    // An approved team clears the track, so before the verdict count the rejections that led up to this vote
    const earlier = voteHistory.slice(0, -1);
    const before = earlier.length - 1 - earlier.map((entry) => entry.approved).lastIndexOf(true);

    const next = approved ? 'They set out on the quest.'
        : voteResult.gameOver ? 'That is the fifth in a row, so Evil wins.'
            : `The crown moves to ${currentLeader?.name || 'the next player'}.`;

    return (
        <main className="scene vote-result">
            <TopBar quiet />
            <QuestPath />
            <div className="ask" role="status">
                {verdict
                    ? <h2 className="pop" key="verdict">{approved ? 'Team approved' : 'Team rejected'}</h2>
                    : <h2>Opening the votes</h2>}
                <p>{verdict && next}</p>
            </div>
            <Players
                team={verdict && !approved ? [] : team.map((p) => p.id)}
                show={show}
                crown={verdict && !approved && !voteResult.gameOver ? currentLeader?.id : leader.id}
            />
            <div className="end">
                <p className="tally"><b>{count('approve')}</b> to <b>{count('reject')}</b></p>
                <Rejections count={verdict ? rejectionTrack : before} />
            </div>
        </main>
    );
}
