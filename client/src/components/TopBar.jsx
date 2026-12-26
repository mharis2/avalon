import React from 'react';
import { useGame } from '../context/GameContext';
import Icon from './Icon';
import { useOpen } from './Shell';

// quiet: keeps its space, but shows nothing while a big moment plays
export default function TopBar({ quiet = false }) {
    const { roomCode, phase, roleInfo, miniGameEnabled, isHost } = useGame();
    const open = useOpen();

    const lobby = phase === 'LOBBY';
    const playing = Boolean(roomCode) && !lobby && phase !== 'ROLE_REVEAL';
    const over = phase === 'GAME_OVER';

    const link = (name, icon, text) => (
        <button type="button" className="bar-link" onClick={() => open(name)}>
            <Icon name={icon} />
            <span>{text}</span>
        </button>
    );
    const button = (name, icon, text) => (
        <button type="button" onClick={() => open(name)} aria-label={text} title={text}>
            <Icon name={icon} />
        </button>
    );

    return (
        <header className={`bar ${quiet ? 'quiet' : ''}`}>
            {lobby && link('leave', 'door', 'Leave')}
            {playing && !over && roleInfo && link('role', 'eye', 'My role')}
            <span className="bar-icons">
                {roomCode && (miniGameEnabled || isHost) && button('brainrot', 'game', miniGameEnabled ? 'Play Brainrot' : 'Brainrot is off')}
                {playing && button('votes', 'list', 'Past votes')}
                {button('rules', 'book', 'Rules')}
                {roomCode && !lobby && button('leave', 'door', 'Leave the game')}
            </span>
        </header>
    );
}
