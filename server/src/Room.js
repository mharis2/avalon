const { randomUUID } = require('crypto');
const {
    PHASES,
    MIN_PLAYERS,
    QUEST_TEAM_SIZES,
    MAX_REJECTIONS,
    TEAM_GOOD,
    TEAM_EVIL,
} = require('./constants');
const {
    assignRoles,
    getRoleInfo,
    evaluateQuest,
    checkWinCondition,
    validateTeamProposal,
    processVotes,
    shuffle,
} = require('./gameLogic');

class Room {
    constructor(code, hostPlayer) {
        this.code = code;
        hostPlayer.connected = true;
        this.players = [hostPlayer];
        this.hostId = hostPlayer.id;
        this.phase = PHASES.LOBBY;

        // Secrets that prove who owns a seat: playerId → token. Kept apart from `players`,
        // because player objects are sent to everyone.
        this.seatTokens = new Map();

        // Goes up on every reset, so a timer can tell that its game is over
        this.gameNumber = 0;

        // Host-configurable role toggles
        this.enabledRoles = {
            merlin: true,
            assassin: true,
            percival: false,
            morgana: false,
            mordred: false,
            oberon: false,
        };

        // Game state (populated on start)
        this.roleAssignments = {};
        this.currentLeaderIndex = 0;
        this.currentQuestIndex = 0;
        this.currentQuestReveal = null;
        this.phaseAfterReveal = null;
        this.rejectionTrack = 0;
        this.questResults = [];        // Array of { passed, failCount, successCount }
        this.proposedTeam = [];
        this.votes = {};               // { playerId: 'approve'|'reject' }
        this.questActions = {};        // { playerId: 'success'|'fail' }
        this.voteHistory = [];         // Array of { leader, team, votes, approved }
        this.winner = null;
        this.winReason = null;
        this.assassinationTarget = null;

        // When someone leaves in the middle of a game, see playerLeaves()
        this.gone = [];                // players the game goes on without
        this.calledOffTeams = 0;       // teams that were given up because of it
        this.crownMoved = false;       // the leader left mid-round, so the crown is already with the next one
        this.questPlayerCount = 0;     // how many were playing when the current team was approved

        // Countdown sync
        this.countdownStartTime = null;

        // Mini-game toggle (host can disable)
        this.miniGameEnabled = true;
    }

    // ─── Player Management ──────────────────────────────────────────
    addPlayer(player) {
        if (this.phase !== PHASES.LOBBY) {
            throw new Error('Game already in progress');
        }
        if (this.players.length >= 10) {
            throw new Error('Room is full (max 10 players)');
        }
        if (this.players.find(p => p.name.toLowerCase() === player.name.toLowerCase())) {
            throw new Error('Name already taken');
        }

        player.connected = true; // Track connection status
        this.players.push(player);
    }

    /*
     * Someone is gone for good: they left, or stayed offline for too long. The game goes on if it can.
     * Returns what it means for the others, and socketHandlers.js tells them:
     *   'lobby'       no game is running
     *   'over'        the game is already decided, and everyone is looking at the result
     *   'again'       nobody has played yet, so the roles have to be dealt again
     *   'ended'       too few players are left
     *   'called-off'  the round needed them. The team is given up without a rejection, and the crown moves on
     *   'crown'       they were choosing a team, so the crown moves on
     *   'won'         they were the Assassin, and nobody else can strike Merlin
     *   'goes-on'     the round can do without them
     */
    playerLeaves(playerId) {
        const player = this.getPlayer(playerId);
        this.seatTokens.delete(playerId);

        // Once the quests are decided, roles still matter. They stay in the list, so the Assassin can
        // strike them too, and in the end everyone sees who was who.
        if (this.questsDecided()) {
            Object.assign(player, { connected: false, gone: true });
            this.passHost(playerId);
            if (this.phase === PHASES.GAME_OVER) return 'over';
            if (this.phase === PHASES.ASSASSINATION && !this.assassinIsHere()) {
                this.endWithoutStrike();
                return 'won';
            }
            return 'goes-on';
        }

        const wasLeader = this.getCurrentLeader()?.id === playerId;
        const cardMissing = this.proposedTeam.includes(playerId) && !this.questActions[playerId];
        this.takeFromList(player);
        this.passHost(playerId);

        if (this.phase === PHASES.LOBBY) return 'lobby';
        if (this.players.length < MIN_PLAYERS) return 'ended';
        if (this.phase === PHASES.COUNTDOWN || this.phase === PHASES.ROLE_REVEAL) return 'again';

        this.gone.push({ ...player, connected: false, gone: true });
        if (this.phase === PHASES.TEAM_PROPOSAL) return wasLeader ? 'crown' : 'goes-on';

        this.crownMoved ||= wasLeader;
        if (this.phase === PHASES.VOTING || (this.phase === PHASES.QUEST && cardMissing)) {
            this.callOffTeam();
            return 'called-off';
        }
        return 'goes-on';
    }

    // The crown is a place in the list, so it has to move along when someone before it goes.
    // If the leader goes, the next player slides into that place.
    takeFromList(player) {
        const index = this.players.indexOf(player);
        this.players.splice(index, 1);
        if (index < this.currentLeaderIndex) this.currentLeaderIndex--;
        if (this.currentLeaderIndex >= this.players.length) this.currentLeaderIndex = 0;
    }

    // Someone who is here has to be the host
    passHost(fromId) {
        if (this.hostId !== fromId) return;
        const others = this.players.filter(p => p.id !== fromId && !p.gone);
        const next = others.find(p => p.connected) || others[0];
        if (next) this.hostId = next.id;
    }

    callOffTeam() {
        // On a quest, the vote for this team is already in the history
        if (this.phase === PHASES.QUEST) this.voteHistory[this.voteHistory.length - 1].calledOff = true;
        this.calledOffTeams++;
        this.transitionToTeamProposal();
        this.advanceLeader();
    }

    questsDecided() {
        return this.phase === PHASES.ASSASSINATION || this.phase === PHASES.GAME_OVER
            || (this.phase === PHASES.QUEST_REVEAL && this.phaseAfterReveal !== PHASES.TEAM_PROPOSAL);
    }

    // Whoever left earlier comes back into the list for the end of the game
    seatTheGone() {
        this.players.push(...this.gone);
        this.gone = [];
    }

    // Offline, and the game cannot go on without them
    isMissing(player) {
        if (player.connected || player.gone) return false;
        switch (this.phase) {
            case PHASES.ROLE_REVEAL: return !this._readyPlayers?.has(player.id);
            case PHASES.TEAM_PROPOSAL: return player === this.getCurrentLeader();
            case PHASES.VOTING: return !this.votes[player.id];
            case PHASES.QUEST: return this.proposedTeam.includes(player.id) && !this.questActions[player.id];
            case PHASES.ASSASSINATION: return true; // only one can be needed, but that would tell who the Assassin is
            default: return false;
        }
    }

    assassinIsHere() {
        return this.players.some(p => !p.gone && this.roleAssignments[p.id]?.key === 'assassin');
    }

    // Good has won three quests, and there is nobody left who could still take that away
    endWithoutStrike() {
        this.phase = PHASES.GAME_OVER;
        this.winner = TEAM_GOOD;
        this.winReason = 'assassin_gone';
    }

    getPlayer(playerId) {
        return this.players.find(p => p.id === playerId);
    }

    // ─── Seat Tokens ────────────────────────────────────────────────
    // Player IDs are public, so an ID alone must not be enough to come back as that player.
    issueSeatToken(playerId) {
        const token = randomUUID();
        this.seatTokens.set(playerId, token);
        return token;
    }

    ownsSeat(playerId, token) {
        return typeof token === 'string' && this.seatTokens.get(playerId) === token;
    }

    // ─── Role Toggles ──────────────────────────────────────────────
    toggleRole(roleKey) {
        if (this.enabledRoles[roleKey] === undefined) return;

        const newVal = !this.enabledRoles[roleKey];
        this.enabledRoles[roleKey] = newVal;

        // Dependencies:
        if (roleKey === 'merlin' || roleKey === 'assassin') {
            this.enabledRoles.merlin = newVal;
            this.enabledRoles.assassin = newVal;
            if (!newVal) {
                this.enabledRoles.percival = false;
                this.enabledRoles.morgana = false;
            }
        } else if (roleKey === 'percival') {
            if (newVal) {
                this.enabledRoles.morgana = true;
                this.enabledRoles.merlin = true;
                this.enabledRoles.assassin = true;
            } else {
                this.enabledRoles.morgana = false;
            }
        } else if (roleKey === 'morgana') {
            if (newVal) {
                this.enabledRoles.percival = true;
                this.enabledRoles.merlin = true;
                this.enabledRoles.assassin = true;
            } else {
                this.enabledRoles.percival = false;
            }
        }
    }

    // ─── Start Game ─────────────────────────────────────────────────
    startGame() {
        if (this.players.length < MIN_PLAYERS) {
            throw new Error(`Need at least ${MIN_PLAYERS} players to start`);
        }
        if (this.players.length > 10) {
            throw new Error('Maximum 10 players');
        }

        // Assign roles
        this.roleAssignments = assignRoles(this.players, this.enabledRoles);

        // Randomize starting leader
        this.currentLeaderIndex = Math.floor(Math.random() * this.players.length);
        this.currentQuestIndex = 0;
        this.rejectionTrack = 0;
        this.questResults = [];
        this.voteHistory = [];
        this.winner = null;
        this.winReason = null;

        // Start countdown
        this.phase = PHASES.COUNTDOWN;
        this.countdownStartTime = Date.now();
    }

    // ─── Role Info for a Player ─────────────────────────────────────
    getRoleInfoForPlayer(playerId) {
        return getRoleInfo(playerId, this.roleAssignments, [...this.players, ...this.gone]);
    }

    // ─── Transition to Role Reveal ──────────────────────────────────
    transitionToRoleReveal() {
        this.phase = PHASES.ROLE_REVEAL;
    }

    // ─── Transition to Team Proposal ────────────────────────────────
    transitionToTeamProposal() {
        this.phase = PHASES.TEAM_PROPOSAL;
        this.proposedTeam = [];
        this.votes = {};
        this.questActions = {};
    }

    // ─── Get Current Leader ─────────────────────────────────────────
    getCurrentLeader() {
        return this.players[this.currentLeaderIndex];
    }

    // ─── Get Player Count ───────────────────────────────────────────
    // The number that team sizes and the two-fail rule go by. A quest keeps the number from when its team
    // was approved, so the rules do not change under it if someone leaves.
    getPlayerCount() {
        return this.phase === PHASES.QUEST ? this.questPlayerCount : this.players.length;
    }

    // ─── Get Current Quest Team Size ────────────────────────────────
    getCurrentQuestTeamSize() {
        return QUEST_TEAM_SIZES[this.getPlayerCount()]?.[this.currentQuestIndex];
    }

    // ─── Propose Team ──────────────────────────────────────────────
    proposeTeam(leaderId, team) {
        if (this.phase !== PHASES.TEAM_PROPOSAL) {
            throw new Error('Not in team proposal phase');
        }
        const leader = this.getCurrentLeader();
        if (leader.id !== leaderId) {
            throw new Error('Only the leader can propose a team');
        }

        const playerIds = this.players.map(p => p.id);
        const validation = validateTeamProposal(team, this.currentQuestIndex, this.players.length, playerIds);
        if (!validation.valid) {
            throw new Error(validation.error);
        }

        this.proposedTeam = team;
        this.votes = {};
        this.phase = PHASES.VOTING;
    }

    // ─── Submit Vote ────────────────────────────────────────────────
    submitVote(playerId, vote) {
        if (this.phase !== PHASES.VOTING) {
            throw new Error('Not in voting phase');
        }
        if (!['approve', 'reject'].includes(vote)) {
            throw new Error('Vote must be "approve" or "reject"');
        }
        if (!this.players.find(p => p.id === playerId)) {
            throw new Error('Player not in this game');
        }
        this.votes[playerId] = vote;
    }

    allVotesIn() {
        return Object.keys(this.votes).length === this.players.length;
    }

    // ─── Resolve Votes ─────────────────────────────────────────────
    resolveVotes() {
        const result = processVotes(this.votes, this.players.length);

        // Record in vote history
        const leader = this.getCurrentLeader();
        this.voteHistory.push({
            leader: { id: leader.id, name: leader.name },
            team: this.proposedTeam.map(id => {
                const p = this.getPlayer(id);
                return p ? { id: p.id, name: p.name } : { id, name: 'Unknown' };
            }),
            votes: { ...this.votes },
            approved: result.approved,
            questIndex: this.currentQuestIndex,
        });

        if (result.approved) {
            // Move to quest phase
            this.phase = PHASES.QUEST;
            this.questActions = {};
            this.rejectionTrack = 0;
            this.questPlayerCount = this.players.length;
        } else {
            // Rejection
            this.rejectionTrack++;

            // Check 5-rejection rule
            const winCheck = checkWinCondition(this.questResults, this.rejectionTrack);
            if (winCheck) {
                this.winner = winCheck.winner;
                this.winReason = winCheck.reason;
                this.phase = PHASES.GAME_OVER;
                return { ...result, gameOver: true, winner: this.winner, winReason: this.winReason };
            }

            // Advance leader and go back to proposal
            this.advanceLeader();
            this.phase = PHASES.TEAM_PROPOSAL;
            this.proposedTeam = [];
            this.votes = {};
        }

        return { ...result, gameOver: false };
    }

    // ─── Submit Quest Action ────────────────────────────────────────
    submitQuestAction(playerId, action) {
        if (this.phase !== PHASES.QUEST) {
            throw new Error('Not in quest phase');
        }
        if (!this.proposedTeam.includes(playerId)) {
            throw new Error('You are not on this quest team');
        }
        if (!['success', 'fail'].includes(action)) {
            throw new Error('Action must be "success" or "fail"');
        }

        // Good players MUST play success
        const role = this.roleAssignments[playerId];
        if (role && role.team === TEAM_GOOD && action === 'fail') {
            throw new Error('Good players must play Success');
        }

        this.questActions[playerId] = action;
    }

    allQuestActionsIn() {
        return Object.keys(this.questActions).length === this.proposedTeam.length;
    }

    // ─── Resolve Quest ─────────────────────────────────────────────
    resolveQuest() {
        const actions = Object.values(this.questActions).sort((a, b) => {
            if (a === 'success' && b === 'fail') return -1;
            if (a === 'fail' && b === 'success') return 1;
            return 0;
        });
        const result = evaluateQuest(actions, this.currentQuestIndex, this.getPlayerCount());

        this.questResults.push(result);
        this.currentQuestIndex++;

        let nextPhase = null;
        let winState = null;

        // Check win condition
        const winCheck = checkWinCondition(this.questResults, this.rejectionTrack);
        if (winCheck) {
            if (winCheck.goToAssassination && this.enabledRoles.merlin && this.assassinIsHere()) {
                // Good passed 3 quests, but Assassin gets to try
                nextPhase = PHASES.ASSASSINATION;
                winState = { ...result, goToAssassination: true, gameOver: false };
            } else if (winCheck.goToAssassination && this.enabledRoles.merlin) {
                // The Assassin has left
                nextPhase = PHASES.GAME_OVER;
                this.winner = TEAM_GOOD;
                this.winReason = 'assassin_gone';
                winState = { ...result, goToAssassination: false, gameOver: true, winner: this.winner, winReason: this.winReason };
            } else if (winCheck.goToAssassination && !this.enabledRoles.merlin) {
                // No Merlin → Good wins outright
                nextPhase = PHASES.GAME_OVER;
                this.winner = TEAM_GOOD;
                this.winReason = 'three_quests_passed';
                winState = { ...result, goToAssassination: false, gameOver: true, winner: TEAM_GOOD, winReason: 'three_quests_passed' };
            } else {
                nextPhase = PHASES.GAME_OVER;
                this.winner = winCheck.winner;
                this.winReason = winCheck.reason;
                winState = { ...result, goToAssassination: false, gameOver: true, winner: winCheck.winner, winReason: winCheck.reason };
            }
        } else {
            // Next quest: advance leader, back to proposal
            nextPhase = PHASES.TEAM_PROPOSAL;
            winState = { ...result, goToAssassination: false, gameOver: false };
        }

        this.phase = PHASES.QUEST_REVEAL;
        this.phaseAfterReveal = nextPhase;
        this.currentQuestReveal = { actions, result: winState };

        return {
            actions,
            result: winState,
            nextPhase,
        };
    }

    // ─── Finish Quest Reveal ────────────────────────────────────────
    // Moves on to what resolveQuest() decided, once players have seen the cards.
    finishQuestReveal() {
        if (this.phase !== PHASES.QUEST_REVEAL) {
            throw new Error('Not in quest reveal phase');
        }

        if (this.phaseAfterReveal === PHASES.TEAM_PROPOSAL) {
            this.transitionToTeamProposal();
            this.advanceLeader();
            this.rejectionTrack = 0;
            this.currentQuestReveal = null;
        } else {
            this.phase = this.phaseAfterReveal;
            this.seatTheGone();
            // The Assassin can leave while the cards are shown
            if (this.phase === PHASES.ASSASSINATION && !this.assassinIsHere()) this.endWithoutStrike();
        }
        this.phaseAfterReveal = null;
    }

    // ─── Assassination ─────────────────────────────────────────────
    assassinate(assassinId, targetId) {
        if (this.phase !== PHASES.ASSASSINATION) {
            throw new Error('Not in assassination phase');
        }

        // Find the assassin
        const assassinRole = this.roleAssignments[assassinId];
        if (!assassinRole || assassinRole.key !== 'assassin') {
            throw new Error('Only the Assassin can assassinate');
        }

        // Check target is valid
        if (!this.players.find(p => p.id === targetId)) {
            throw new Error('Invalid target');
        }

        this.assassinationTarget = targetId;
        const targetRole = this.roleAssignments[targetId];
        const merlinKilled = targetRole && targetRole.key === 'merlin';

        if (merlinKilled) {
            this.winner = TEAM_EVIL;
            this.winReason = 'merlin_assassinated';
        } else {
            this.winner = TEAM_GOOD;
            this.winReason = 'merlin_survived';
        }

        this.phase = PHASES.GAME_OVER;

        return {
            merlinKilled,
            targetId,
            targetName: this.getPlayer(targetId)?.name,
            winner: this.winner,
            winReason: this.winReason,
        };
    }

    // ─── Advance Leader ─────────────────────────────────────────────
    advanceLeader() {
        if (!this.crownMoved) this.currentLeaderIndex = (this.currentLeaderIndex + 1) % this.players.length;
        this.crownMoved = false;
    }

    // ─── Reset For New Game (keeps players in room) ──────────────────
    resetForNewGame() {
        this.gameNumber++;
        this.phase = PHASES.LOBBY;
        this.players = this.players.filter(p => !p.gone);
        this.gone = [];
        this.calledOffTeams = 0;
        this.crownMoved = false;
        this.questPlayerCount = 0;
        this.roleAssignments = {};
        this.currentLeaderIndex = 0;
        this.currentQuestIndex = 0;
        this.currentQuestReveal = null;
        this.phaseAfterReveal = null;
        this.rejectionTrack = 0;
        this.questResults = [];
        this.proposedTeam = [];
        this.votes = {};
        this.questActions = {};
        this.voteHistory = [];
        this.winner = null;
        this.winReason = null;
        this.assassinationTarget = null;
        this.countdownStartTime = null;
        delete this._readyPlayers;
    }

    // ─── Get Public Game State ──────────────────────────────────────
    getPublicState() {
        return {
            code: this.code,
            phase: this.phase,
            players: this.players.map(p => ({
                id: p.id,
                name: p.name,
                isHost: p.id === this.hostId,
                connected: p.connected,
                gone: Boolean(p.gone),
                missing: this.isMissing(p),
            })),
            gone: this.gone.map(({ id, name }) => ({ id, name })), // for the past votes
            hostId: this.hostId,
            enabledRoles: this.enabledRoles,
            currentLeader: this.getCurrentLeader()
                ? { id: this.getCurrentLeader().id, name: this.getCurrentLeader().name }
                : null,
            currentQuestIndex: this.currentQuestIndex,
            currentQuestTeamSize: this.getCurrentQuestTeamSize(),
            currentQuestReveal: this.currentQuestReveal,
            rejectionTrack: this.rejectionTrack,
            maxRejections: MAX_REJECTIONS,
            questResults: this.questResults,
            proposedTeam: this.proposedTeam,
            voteHistory: this.voteHistory,
            calledOffTeams: this.calledOffTeams,
            gameNumber: this.gameNumber,
            winner: this.winner,
            winReason: this.winReason,
            playerCount: this.getPlayerCount(),
            questTeamSizes: QUEST_TEAM_SIZES[this.getPlayerCount()] || [],
            countdownStartTime: this.countdownStartTime,
            miniGameEnabled: this.miniGameEnabled,
        };
    }

    // ─── Get Full Reveal (game over) ───────────────────────────────
    getFullReveal() {
        return {
            roleAssignments: Object.fromEntries(
                Object.entries(this.roleAssignments).map(([id, role]) => {
                    const player = this.getPlayer(id);
                    return [id, { ...role, playerName: player?.name || 'Unknown' }];
                })
            ),
            assassinationTarget: this.assassinationTarget,
        };
    }
}

module.exports = Room;
