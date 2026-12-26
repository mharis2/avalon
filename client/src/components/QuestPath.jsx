import React from 'react';
import { useGame } from '../context/GameContext';
import { needsTwoFails } from '../game/rules';
import Icon from './Icon';

// The five quests: how many players each one needs, and how the finished ones went.
// fresh: the index of a result that has only just come in. Then the next quest has not begun yet
export default function QuestPath({ fresh }) {
    const { questTeamSizes, questResults, playerCount } = useGame();
    return (
        <ol className="path">
            {questTeamSizes.map((size, i) => {
                const result = questResults[i];
                const state = result ? (result.passed ? 'good' : 'bad') : i === questResults.length && fresh === undefined ? 'current' : '';
                const about = result ? (result.passed ? 'succeeded' : 'failed') : `${size} players`;
                return (
                    <li key={i} className={`${state} ${i === fresh ? 'fresh' : ''}`} aria-label={`Quest ${i + 1}, ${about}`}>
                        {result ? <Icon name={result.passed ? 'check' : 'cross'} /> : <b>{size}</b>}
                        {!result && needsTwoFails(i, playerCount) && <sup>*</sup>}
                    </li>
                );
            })}
        </ol>
    );
}
