import React from 'react';
import { useGame } from '../context/GameContext';
import Assassination from './Assassination';
import GameOver from './GameOver';
import QuestPhase from './QuestPhase';
import QuestReveal from './QuestReveal';
import TeamProposal from './TeamProposal';
import VoteResult from './VoteResult';
import VotingPhase from './VotingPhase';
import './GameBoard.css';

// Picks the screen for each phase of a running game
export default function GameBoard() {
    const { phase, showingResult, assassinationResult } = useGame();

    // The server is already one step ahead while these two play
    if (showingResult === 'vote') return <VoteResult />;
    if (showingResult === 'strike' && assassinationResult) return <Assassination />;

    switch (phase) {
        case 'TEAM_PROPOSAL': return <TeamProposal />;
        case 'VOTING': return <VotingPhase />;
        case 'QUEST': return <QuestPhase />;
        case 'QUEST_REVEAL': return <QuestReveal />;
        case 'ASSASSINATION': return <Assassination />;
        default: return <GameOver />;
    }
}
