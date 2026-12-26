import React from 'react';
import { useGame } from '../context/GameContext';
import { list } from '../game/words';

// What your role lets you know
export default function RoleText() {
    const { roleInfo, enabledRoles } = useGame();
    const { roleKey, team, knownPlayers } = roleInfo;
    const names = knownPlayers.map((p) => p.name || 'a player who left');
    const who = <b>{list(names)}</b>;
    const are = names.length > 1 ? 'are' : 'is';

    if (team === 'good') {
        return (
            <p>
                You are Good.{' '}
                {roleKey === 'merlin' && (names.length ? <>{who} {are} Evil.</> : 'You see nobody who is Evil.')}
                {roleKey === 'merlin' && (enabledRoles.mordred ? ' Mordred is hidden from you.' : ' Don’t let the Assassin notice you.')}
                {roleKey === 'percival' && (names.length > 1
                    ? <>{who} are Merlin and Morgana, but you can’t tell which is which.</>
                    : <>{who} is Merlin.</>)}
                {roleKey === 'loyalServant' && 'You know nothing about the others, so watch how they vote.'}
            </p>
        );
    }
    if (roleKey === 'oberon') {
        return <p>You are Evil, but you don’t know the others and they don’t know you.</p>;
    }
    return (
        <p>
            {names.length ? <>You are Evil, together with {who}.</> : 'You are Evil, and you know of nobody else.'}
            {roleKey === 'assassin' && ' If Good wins three quests, you get one strike at Merlin.'}
            {roleKey === 'morgana' && ' Percival can’t tell you and Merlin apart.'}
            {roleKey === 'mordred' && ' Merlin can’t see you.'}
            {enabledRoles.oberon && ' Oberon is Evil too, but hidden from you.'}
        </p>
    );
}
