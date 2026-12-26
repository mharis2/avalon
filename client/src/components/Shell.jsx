import React, { createContext, useContext, useEffect, useState } from 'react';
import { useGame } from '../context/GameContext';
import AbsentSheet from './AbsentSheet';
import LeaveSheet from './LeaveSheet';
import MiniGame from './MiniGame';
import RoleSheet from './RoleSheet';
import RulesDrawer from './RulesDrawer';
import VoteHistory from './VoteHistory';
import './Shell.css';

const OpenContext = createContext(null);

// open('role' | 'votes' | 'rules' | 'leave' | 'absent' | 'brainrot')
export const useOpen = () => useContext(OpenContext);

// Everything that lies on top of the screens: the sheets, one of which is the mini-game, and short messages
export default function Shell({ children }) {
    const { phase, roomCode, showingResult, miniGameEnabled, isHost, tell } = useGame();
    const [sheet, setSheet] = useState(null);

    // Nothing may cover a big moment. It would also give the result away, because the vote history already has it
    const bigMoment = phase === 'COUNTDOWN' || phase === 'QUEST_REVEAL' || showingResult !== null;
    const place = !roomCode ? 'home' : phase === 'LOBBY' ? 'lobby' : 'game';
    useEffect(() => setSheet(null), [bigMoment, place]);

    // The host can still open it, because the switch is in there
    const stopped = sheet === 'brainrot' && !miniGameEnabled && !isHost;
    useEffect(() => {
        if (!stopped) return;
        setSheet(null);
        tell('The host switched Brainrot off.');
    }, [stopped, tell]);

    const close = () => setSheet(null);

    return (
        <OpenContext.Provider value={setSheet}>
            {children}
            {sheet === 'role' && <RoleSheet onClose={close} />}
            {sheet === 'votes' && <VoteHistory onClose={close} />}
            {sheet === 'rules' && <RulesDrawer onClose={close} />}
            {sheet === 'leave' && <LeaveSheet onClose={close} />}
            {sheet === 'absent' && <AbsentSheet onClose={close} />}
            {sheet === 'brainrot' && <MiniGame onClose={close} />}
            <Messages />
        </OpenContext.Provider>
    );
}

function Messages() {
    const { connected, roomCode, notice, clearNotice } = useGame();

    useEffect(() => {
        if (!notice) return undefined;
        const timer = setTimeout(clearNotice, 6000);
        return () => clearTimeout(timer);
    }, [notice, clearNotice]);

    return (
        <div className="messages" role="status">
            {!connected && (
                <p className="message offline">
                    {roomCode ? 'Connection lost. Trying to get you back in' : 'Connecting to the game'}
                </p>
            )}
            {notice && (
                <button type="button" className="message" key={notice.text} onClick={clearNotice}>{notice.text}</button>
            )}
        </div>
    );
}
