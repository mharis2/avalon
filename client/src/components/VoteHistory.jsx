import React from 'react';
import { useGame } from '../context/GameContext';
import { people } from '../game/words';
import Icon from './Icon';
import Sheet from './Sheet';
import './VoteHistory.css';

export default function VoteHistory({ onClose }) {
    const { voteHistory, questResults, players, gone, playerId } = useGame();
    const nameOf = (id) => (id === playerId ? 'You' : [...players, ...gone].find((p) => p.id === id)?.name || 'Someone who left');

    const outcome = ({ approved, calledOff, questIndex }) => {
        if (!approved) return 'Team rejected';
        if (calledOff) return 'Called off';
        const quest = questResults[questIndex];
        if (!quest) return 'On the quest now';
        return quest.passed ? 'Quest succeeded' : 'Quest failed';
    };
    const voters = (votes, vote) => Object.keys(votes).filter((id) => votes[id] === vote).map(nameOf).join(', ') || 'Nobody';

    return (
        <Sheet label="Past votes" onClose={onClose}>
            <h2>Past votes</h2>
            {voteHistory.length === 0 && <p>Nobody has voted yet. Every vote of this game will be listed here.</p>}
            <ol className="votes">
                {[...voteHistory].reverse().map((entry, i) => (
                    <li key={voteHistory.length - i}>
                        <b>Quest {entry.questIndex + 1}, led by {entry.leader.id === playerId ? 'you' : entry.leader.name}</b>
                        <span>{outcome(entry)}</span>
                        <p>Team: {people(entry.team, playerId)}</p>
                        <p className="yes"><Icon name="check" />{voters(entry.votes, 'approve')}</p>
                        <p className="no"><Icon name="cross" />{voters(entry.votes, 'reject')}</p>
                    </li>
                ))}
            </ol>
        </Sheet>
    );
}
