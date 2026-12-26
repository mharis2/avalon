import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { needsTwoFails } from '../game/rules';
import lake from '../lake/engine';
import Players from '../lake/Players';
import useMood from '../lake/useMood';
import Absent from './Absent';
import Bored from './Bored';
import QuestPath from './QuestPath';
import Rejections from './Rejections';
import TopBar from './TopBar';

export default function TeamProposal() {
    const { players, playerCount, currentLeader, isLeader, currentQuestIndex, questTeamSizes, acted, proposeTeam } = useGame();
    const [picked, setPicked] = useState([]);
    useMood('day');

    const size = questTeamSizes[currentQuestIndex];
    // If someone leaves, they may have been picked, and the team can get smaller
    const team = picked.filter((id) => players.some((p) => p.id === id)).slice(0, size);
    const missing = size - team.length;
    const twoFails = needsTwoFails(currentQuestIndex, playerCount) && 'It takes two Fails to sink this quest.';

    const pick = (id) => {
        lake.ring(id, 0.8);
        if (team.includes(id)) setPicked(team.filter((other) => other !== id));
        else if (missing > 0) setPicked([...team, id]);
    };

    return (
        <main className="scene">
            <TopBar />
            <QuestPath />
            <div className="ask">
                {isLeader ? (
                    <>
                        <h2>Draw {size} players together</h2>
                        <p>{twoFails} Your own vote counts as approve.</p>
                    </>
                ) : (
                    <>
                        <h2>{currentLeader.name} is choosing {size} players</h2>
                        <p>{twoFails || 'Then everyone votes on the team.'}</p>
                    </>
                )}
            </div>
            <Players team={team} open={isLeader} onPick={isLeader && !acted ? pick : undefined} />
            <div className="end">
                {isLeader ? (
                    <button type="button" className="btn" disabled={missing > 0 || acted} onClick={() => proposeTeam(team)}>
                        {missing > 0 ? `Choose ${missing} more` : 'Propose this team'}
                    </button>
                ) : (
                    <>
                        <Absent />
                        <Bored />
                    </>
                )}
                <Rejections />
            </div>
        </main>
    );
}
