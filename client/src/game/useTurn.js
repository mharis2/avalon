import { useGame } from '../context/GameContext';

// What everybody is waiting for you to do, or null
export default function useTurn() {
    const { phase, acted, isLeader, isOnQuestTeam, roleInfo } = useGame();
    if (acted) return null;
    switch (phase) {
        case 'ROLE_REVEAL': return 'look at your role';
        case 'TEAM_PROPOSAL': return isLeader ? 'choose a team' : null;
        case 'VOTING': return isLeader ? null : 'vote on the team';
        case 'QUEST': return isOnQuestTeam ? 'play your card' : null;
        case 'ASSASSINATION': return roleInfo?.roleKey === 'assassin' ? 'find Merlin' : null;
        default: return null;
    }
}
