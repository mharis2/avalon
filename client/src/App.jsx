import React from 'react';
import Countdown from './components/Countdown';
import GameBoard from './components/GameBoard';
import RoleReveal from './components/RoleReveal';
import Shell from './components/Shell';
import { GameProvider, useGame } from './context/GameContext';
import Lake from './lake/Lake';
import Home from './pages/Home';
import Lobby from './pages/Lobby';

function Screen() {
    const { roomCode, phase } = useGame();
    if (!roomCode || !phase) return <Home />;
    switch (phase) {
        case 'LOBBY': return <Lobby />;
        case 'COUNTDOWN': return <Countdown />;
        case 'ROLE_REVEAL': return <RoleReveal />;
        default: return <GameBoard />;
    }
}

export default function App() {
    return (
        <GameProvider>
            <Lake>
                <Shell>
                    <Screen />
                </Shell>
            </Lake>
        </GameProvider>
    );
}
