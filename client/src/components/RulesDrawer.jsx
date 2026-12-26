import React from 'react';
import { useGame } from '../context/GameContext';
import { needsTwoFails, ROLES, SIDES, TEAM_SIZES } from '../game/rules';
import Figure from '../lake/Figure';
import Sheet from './Sheet';
import './RulesDrawer.css';

export default function RulesDrawer({ onClose }) {
    const { playerCount } = useGame();
    return (
        <Sheet label="Rules" onClose={onClose}>
            <div className="rules">
                <h2>How to play</h2>
                <p>Everyone is secretly Good or Evil. Good wants three quests to succeed. Evil wants to stop them.</p>

                <h3>Good wins if</h3>
                <p>three quests succeed and the Assassin does not find Merlin.</p>
                <h3>Evil wins if</h3>
                <ul>
                    <li>three quests fail,</li>
                    <li>five teams in a row are rejected, or</li>
                    <li>Good wins three quests, but the Assassin finds Merlin.</li>
                </ul>

                <h3>Each quest</h3>
                <ol>
                    <li>The leader picks a team.</li>
                    <li>Everyone votes on it. More than half have to approve, or the next player leads and picks a new team.</li>
                    <li>The team plays cards in secret. Good always plays Success. Evil can play Success or Fail.</li>
                    <li>The cards are shown, but not who played them. A single Fail sinks the quest.</li>
                </ol>
                <p>With seven or more players, quest 4 only fails if there are two Fails.</p>

                <h3>How many players</h3>
                <table>
                    <thead>
                        <tr><th rowSpan="2">Players</th><th rowSpan="2">Good</th><th rowSpan="2">Evil</th><th colSpan="5">Team for quest</th></tr>
                        <tr>{[1, 2, 3, 4, 5].map((n) => <th key={n}>{n}</th>)}</tr>
                    </thead>
                    <tbody>
                        {Object.entries(TEAM_SIZES).map(([count, sizes]) => (
                            <tr key={count} className={Number(count) === playerCount ? 'ours' : ''}>
                                <th>{count}</th>
                                {SIDES[count].map((n, i) => <td key={i}>{n}</td>)}
                                {sizes.map((size, i) => <td key={i}>{size}{needsTwoFails(i, Number(count)) && '*'}</td>)}
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p className="small">* takes two Fails to sink</p>

                <h3>Characters</h3>
                <ul className="characters">
                    {Object.entries(ROLES).map(([key, { name, team, line }]) => (
                        <li key={key} className={team}>
                            <span className="face"><Figure role={key} /></span>
                            <p><b>{name}</b> ({team === 'good' ? 'Good' : 'Evil'})<br />{line}</p>
                        </li>
                    ))}
                </ul>
            </div>
        </Sheet>
    );
}
