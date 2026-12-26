const { v4: uuidv4 } = require('crypto');
const { PHASES } = require('./constants');

function generateId() {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

// ─── Auto-advance helpers ────────────────────────────────────────────
const VOTE_RESULT_DELAY = 4000;   // Show vote result for 4 seconds

// Quest reveal timing — matches client QuestReveal.jsx
// How long the result stays. The time for the cards is added up in resolveQuestAndBroadcast()
const QR_RESULT_VIEW_MS = 3500;

// Countdown: 3, 2 and 1 for a second each, then GO!. Matches client Countdown.jsx
const COUNTDOWN_MS = 4500;

// Every timed step goes through here. The room can be reset while a timer is waiting
// (the host ends the game, or too few players are left), and then the step must not happen.
function laterInThisGame(room, ms, step) {
    const game = room.gameNumber;
    setTimeout(() => {
        if (room.gameNumber === game) step();
    }, ms);
}

function broadcastCountdown(io, room, roomManager) {
    io.to(room.code).emit('game-countdown', {
        countdownStartTime: room.countdownStartTime,
        state: room.getPublicState(),
    });

    laterInThisGame(room, COUNTDOWN_MS, () => {
        room.transitionToRoleReveal();

        // Send each player their private role info
        room.players.forEach(player => {
            const roleInfo = room.getRoleInfoForPlayer(player.id);
            // Find socket for this player
            for (const [sId, m] of roomManager.playerRoomMap.entries()) {
                if (m.playerId === player.id && m.roomCode === room.code) {
                    io.to(sId).emit('role-reveal', {
                        roleInfo,
                        state: room.getPublicState(),
                    });
                    break;
                }
            }
        });
    });
}

// Deals a new game to everyone who is here. If that is not possible, everyone goes back to the lobby.
// name: who left and made it necessary, if anyone did
function dealAgain(io, room, roomManager, name) {
    room.resetForNewGame();
    try {
        room.startGame();
    } catch (err) {
        io.to(room.code).emit('returned-to-lobby', { name, state: room.getPublicState() });
        throw err;
    }
    broadcastCountdown(io, room, roomManager);
}

// Someone is gone for good. Room.playerLeaves() has decided what that means, and this tells the others
function broadcastLeaving(io, roomManager, { room, name, outcome }) {
    if (outcome === 'ended') {
        room.resetForNewGame();
        io.to(room.code).emit('returned-to-lobby', { name, state: room.getPublicState() });
        return;
    }
    if (outcome === 'won') {
        io.to(room.code).emit('game-over', {
            winner: room.winner,
            winReason: room.winReason,
            reveal: room.getFullReveal(),
            state: room.getPublicState(),
        });
        return;
    }

    io.to(room.code).emit('player-left', { name, outcome, state: room.getPublicState() });
    if (outcome === 'again') {
        try {
            dealAgain(io, room, roomManager, name);
        } catch { /* everyone is back in the lobby, and it says what is wrong */ }
    }
}

function resolveVotesAndBroadcast(io, room) {
    const result = room.resolveVotes();

    io.to(room.code).emit('vote-result', {
        votes: room.voteHistory[room.voteHistory.length - 1].votes,
        approved: result.approved,
        approvals: result.approvals,
        rejections: result.rejections,
        rejectionTrack: room.rejectionTrack,
        gameOver: result.gameOver,
        winner: result.winner,
        winReason: result.winReason,
        state: room.getPublicState(),
    });

    if (result.gameOver) {
        laterInThisGame(room, VOTE_RESULT_DELAY, () => {
            room.seatTheGone();
            io.to(room.code).emit('game-over', {
                winner: room.winner,
                winReason: room.winReason,
                reveal: room.getFullReveal(),
                state: room.getPublicState(),
            });
        });
    } else {
        // Auto-advance to next phase after delay
        laterInThisGame(room, VOTE_RESULT_DELAY, () => {
            io.to(room.code).emit('phase-change', {
                phase: room.phase,
                state: room.getPublicState(),
            });
        });
    }
}

function resolveQuestAndBroadcast(io, room) {
    const questResult = room.resolveQuest();

    // The phase is now QUEST_REVEAL. Broadcast this to all clients.
    io.to(room.code).emit('phase-change', {
        phase: room.phase,
        state: room.getPublicState(),
    });

    // Auto-advance after animation
    // Frontend timing table:
    // For n cards where n > 0:
    // Cards 0 to n-2: each takes 1.2s (facedown) + 1.5s (flipped) = 2.7s
    // Card n-1 (final): takes 2.5s (facedown) + 1.5s (flipped) = 4.0s
    // Total cards duration: (n - 1) * 2.7s + 4.0s
    const teamSize = questResult.actions.length;
    const cardsDuration = teamSize > 0 ? ((teamSize - 1) * 2700 + 4000) : 0;
    const animationDuration = cardsDuration + QR_RESULT_VIEW_MS;

    laterInThisGame(room, animationDuration, () => {
        room.finishQuestReveal();

        if (room.phase === PHASES.GAME_OVER) {
            io.to(room.code).emit('game-over', {
                winner: room.winner,
                winReason: room.winReason,
                reveal: room.getFullReveal(),
                state: room.getPublicState(),
            });
        } else {
            // Auto-advance to assassination or next proposal
            io.to(room.code).emit('phase-change', {
                phase: room.phase,
                state: room.getPublicState(),
            });
        }
    });
}

function setupSocketHandlers(io, roomManager) {
    io.on('connection', (socket) => {
        console.log(`[Socket] Connected: ${socket.id}`);

        // ═══════════════════════════════════════════════════════════════
        //  LOBBY: Create Room
        // ═══════════════════════════════════════════════════════════════
        socket.on('create-room', ({ playerName }, callback) => {
            try {
                if (!playerName || playerName.trim().length === 0) {
                    return callback({ error: 'Name is required' });
                }
                if (playerName.trim().length > 20) {
                    return callback({ error: 'Name must be 20 characters or less' });
                }

                const playerId = generateId();
                const player = { id: playerId, name: playerName.trim(), socketId: socket.id };
                const room = roomManager.createRoom(player, socket.id);
                const token = room.issueSeatToken(playerId);

                socket.join(room.code);
                callback({ success: true, roomCode: room.code, playerId, token, state: room.getPublicState() });
            } catch (err) {
                callback({ error: err.message });
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  LOBBY: Join Room
        // ═══════════════════════════════════════════════════════════════
        socket.on('join-room', ({ roomCode, playerName }, callback) => {
            try {
                if (!playerName || playerName.trim().length === 0) {
                    return callback({ error: 'Name is required' });
                }
                if (!roomCode || roomCode.trim().length === 0) {
                    return callback({ error: 'Room code is required' });
                }

                const playerId = generateId();
                const player = { id: playerId, name: playerName.trim(), socketId: socket.id };
                const room = roomManager.joinRoom(roomCode.trim().toUpperCase(), player, socket.id);
                const token = room.issueSeatToken(playerId);

                socket.join(room.code);
                callback({ success: true, roomCode: room.code, playerId, token, state: room.getPublicState() });

                // Notify other players
                socket.to(room.code).emit('player-joined', {
                    player: { id: playerId, name: playerName.trim() },
                    state: room.getPublicState(),
                });
            } catch (err) {
                callback({ error: err.message });
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  LOBBY: Toggle Role
        // ═══════════════════════════════════════════════════════════════
        socket.on('toggle-role', ({ roleKey }, callback) => {
            try {
                const room = roomManager.getRoomBySocket(socket.id);
                if (!room) return callback?.({ error: 'Not in a room' });

                const mapping = roomManager.getPlayerMapping(socket.id);
                if (mapping.playerId !== room.hostId) {
                    return callback?.({ error: 'Only the host can toggle roles' });
                }

                room.toggleRole(roleKey);
                io.to(room.code).emit('roles-updated', {
                    enabledRoles: room.enabledRoles,
                    state: room.getPublicState(),
                });
                callback?.({ success: true });
            } catch (err) {
                callback?.({ error: err.message });
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  LOBBY: Start Game
        // ═══════════════════════════════════════════════════════════════
        socket.on('start-game', (_, callback) => {
            try {
                const room = roomManager.getRoomBySocket(socket.id);
                if (!room) return callback?.({ error: 'Not in a room' });

                const mapping = roomManager.getPlayerMapping(socket.id);
                if (mapping.playerId !== room.hostId) {
                    return callback?.({ error: 'Only the host can start the game' });
                }

                room.startGame();
                broadcastCountdown(io, room, roomManager);

                callback?.({ success: true });
            } catch (err) {
                callback?.({ error: err.message });
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  GAME: Ready (after role reveal)
        // ═══════════════════════════════════════════════════════════════
        socket.on('player-ready', (_, callback) => {
            try {
                const room = roomManager.getRoomBySocket(socket.id);
                if (!room) return callback?.({ error: 'Not in a room' });

                // The roles can be dealt again just before this arrives. Then it is about the old ones
                if (room.phase !== PHASES.ROLE_REVEAL) return callback?.({ success: true });

                const mapping = roomManager.getPlayerMapping(socket.id);
                if (!room._readyPlayers) room._readyPlayers = new Set();
                room._readyPlayers.add(mapping.playerId);

                io.to(room.code).emit('player-ready-update', {
                    readyCount: room._readyPlayers.size,
                    totalPlayers: room.players.length,
                });

                // All ready → move to team proposal
                if (room._readyPlayers.size >= room.players.length) {
                    room.transitionToTeamProposal();
                    delete room._readyPlayers;
                    io.to(room.code).emit('phase-change', {
                        phase: room.phase,
                        state: room.getPublicState(),
                    });
                }

                callback?.({ success: true });
            } catch (err) {
                callback?.({ error: err.message });
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  GAME: Propose Team
        // ═══════════════════════════════════════════════════════════════
        socket.on('propose-team', ({ team }, callback) => {
            try {
                const room = roomManager.getRoomBySocket(socket.id);
                if (!room) return callback?.({ error: 'Not in a room' });

                const mapping = roomManager.getPlayerMapping(socket.id);
                room.proposeTeam(mapping.playerId, team);

                // Leader auto-votes approve
                room.submitVote(mapping.playerId, 'approve');

                io.to(room.code).emit('team-proposed', {
                    leader: room.getCurrentLeader(),
                    team: room.proposedTeam,
                    state: room.getPublicState(),
                });

                // Broadcast that leader has already voted
                io.to(room.code).emit('vote-submitted', {
                    votedCount: Object.keys(room.votes).length,
                    totalPlayers: room.players.length,
                });

                // Check if all votes are in (possible in small games if leader is the only player... edge case)
                if (room.allVotesIn()) {
                    resolveVotesAndBroadcast(io, room, roomManager);
                }

                callback?.({ success: true });
            } catch (err) {
                callback?.({ error: err.message });
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  GAME: Submit Vote
        // ═══════════════════════════════════════════════════════════════
        socket.on('submit-vote', ({ vote }, callback) => {
            try {
                const room = roomManager.getRoomBySocket(socket.id);
                if (!room) return callback?.({ error: 'Not in a room' });

                const mapping = roomManager.getPlayerMapping(socket.id);
                room.submitVote(mapping.playerId, vote);

                // Notify that someone voted
                io.to(room.code).emit('vote-submitted', {
                    votedCount: Object.keys(room.votes).length,
                    totalPlayers: room.players.length,
                });

                // All votes in → resolve
                if (room.allVotesIn()) {
                    resolveVotesAndBroadcast(io, room, roomManager);
                }

                callback?.({ success: true });
            } catch (err) {
                callback?.({ error: err.message });
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  GAME: Submit Quest Action
        // ═══════════════════════════════════════════════════════════════
        socket.on('submit-quest-action', ({ action }, callback) => {
            try {
                const room = roomManager.getRoomBySocket(socket.id);
                if (!room) return callback?.({ error: 'Not in a room' });

                const mapping = roomManager.getPlayerMapping(socket.id);
                room.submitQuestAction(mapping.playerId, action);

                // Always emit the submitted count (mirrors vote-submitted pattern)
                io.to(room.code).emit('quest-action-submitted', {
                    submittedCount: Object.keys(room.questActions).length,
                    totalTeamSize: room.proposedTeam.length,
                });

                // All actions in → resolve immediately (no delay)
                if (room.allQuestActionsIn()) {
                    resolveQuestAndBroadcast(io, room);
                }

                callback?.({ success: true });
            } catch (err) {
                callback?.({ error: err.message });
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  GAME: Assassinate
        // ═══════════════════════════════════════════════════════════════
        socket.on('assassinate', ({ targetId }, callback) => {
            try {
                const room = roomManager.getRoomBySocket(socket.id);
                if (!room) return callback?.({ error: 'Not in a room' });

                const mapping = roomManager.getPlayerMapping(socket.id);
                const result = room.assassinate(mapping.playerId, targetId);

                io.to(room.code).emit('assassination-result', {
                    ...result,
                    reveal: room.getFullReveal(),
                    state: room.getPublicState(),
                });

                io.to(room.code).emit('game-over', {
                    winner: room.winner,
                    winReason: room.winReason,
                    reveal: room.getFullReveal(),
                    state: room.getPublicState(),
                });

                callback?.({ success: true });
            } catch (err) {
                callback?.({ error: err.message });
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  GAME: Return to Lobby
        // ═══════════════════════════════════════════════════════════════
        socket.on('return-to-lobby', (_, callback) => {
            try {
                const room = roomManager.getRoomBySocket(socket.id);
                if (!room) return callback?.({ error: 'Not in a room' });

                const mapping = roomManager.getPlayerMapping(socket.id);
                if (mapping.playerId !== room.hostId) {
                    return callback?.({ error: 'Only the host can return to lobby' });
                }

                room.resetForNewGame();

                io.to(room.code).emit('returned-to-lobby', {
                    state: room.getPublicState(),
                });

                callback?.({ success: true });
            } catch (err) {
                callback?.({ error: err.message });
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  GAME: Phase advance (after viewing results)
        // ═══════════════════════════════════════════════════════════════
        socket.on('advance-phase', (_, callback) => {
            try {
                const room = roomManager.getRoomBySocket(socket.id);
                if (!room) return callback?.({ error: 'Not in a room' });

                // Send current state to advance UI
                io.to(room.code).emit('phase-change', {
                    phase: room.phase,
                    state: room.getPublicState(),
                });

                callback?.({ success: true });
            } catch (err) {
                callback?.({ error: err.message });
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  GAME: End Game (host only, from any phase)
        // ═══════════════════════════════════════════════════════════════
        socket.on('end-game', (_, callback) => {
            try {
                const room = roomManager.getRoomBySocket(socket.id);
                if (!room) return callback?.({ error: 'Not in a room' });

                const mapping = roomManager.getPlayerMapping(socket.id);
                if (mapping.playerId !== room.hostId) {
                    return callback?.({ error: 'Only the host can end the game' });
                }

                room.resetForNewGame();

                io.to(room.code).emit('returned-to-lobby', {
                    state: room.getPublicState(),
                });

                callback?.({ success: true });
            } catch (err) {
                callback?.({ error: err.message });
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  GAME: Restart Game (host only, starts fresh with same players)
        // ═══════════════════════════════════════════════════════════════
        socket.on('restart-game', (_, callback) => {
            try {
                const room = roomManager.getRoomBySocket(socket.id);
                if (!room) return callback?.({ error: 'Not in a room' });

                const mapping = roomManager.getPlayerMapping(socket.id);
                if (mapping.playerId !== room.hostId) {
                    return callback?.({ error: 'Only the host can restart the game' });
                }

                dealAgain(io, room, roomManager);

                callback?.({ success: true });
            } catch (err) {
                callback?.({ error: err.message });
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  MINI-GAME: Toggle (host only)
        // ═══════════════════════════════════════════════════════════════
        socket.on('toggle-minigame', (_, callback) => {
            try {
                const room = roomManager.getRoomBySocket(socket.id);
                if (!room) return callback?.({ error: 'Not in a room' });

                const mapping = roomManager.getPlayerMapping(socket.id);
                if (mapping.playerId !== room.hostId) {
                    return callback?.({ error: 'Only the host can toggle the mini-game' });
                }

                room.miniGameEnabled = !room.miniGameEnabled;
                io.to(room.code).emit('minigame-toggled', {
                    miniGameEnabled: room.miniGameEnabled,
                });
                callback?.({ success: true, miniGameEnabled: room.miniGameEnabled });
            } catch (err) {
                callback?.({ error: err.message });
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  Explicit Leave
        // ═══════════════════════════════════════════════════════════════
        socket.on('leave-room', (_, callback) => {
            try {
                const result = roomManager.explicitLeaveRoom(socket.id);
                if (result) {
                    socket.leave(result.roomCode);
                    if (result.left) broadcastLeaving(io, roomManager, result.left);
                }
                callback?.({ success: true });
            } catch (err) {
                callback?.({ error: err.message });
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  GAME: Go on without someone who is offline (host only)
        // ═══════════════════════════════════════════════════════════════
        socket.on('remove-player', ({ playerId }, callback) => {
            try {
                const room = roomManager.getRoomBySocket(socket.id);
                if (!room) return callback?.({ error: 'Not in a room' });

                const mapping = roomManager.getPlayerMapping(socket.id);
                if (mapping.playerId !== room.hostId) {
                    return callback?.({ error: 'Only the host can go on without someone' });
                }

                const player = room.getPlayer(playerId);
                if (player?.connected) {
                    return callback?.({ error: `${player.name} is back` });
                }

                const left = roomManager.removePlayerFromRoom(room.code, playerId);
                if (left) broadcastLeaving(io, roomManager, left);

                callback?.({ success: true });
            } catch (err) {
                callback?.({ error: err.message });
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  Disconnect
        // ═══════════════════════════════════════════════════════════════
        socket.on('disconnect', () => {
            console.log(`[Socket] Disconnected: ${socket.id}`);
            const result = roomManager.leaveRoom(socket.id);
            if (result && result.room) {
                io.to(result.roomCode).emit('player-left', {
                    state: result.room.getPublicState(),
                });

                // Remove player fully if they don't reconnect
                const { roomCode, playerId, room } = result;
                const timeoutMs = room.phase === PHASES.LOBBY ? 300000 : 600000; // 5 min lobby, 10 min game

                const timerId = setTimeout(() => {
                    const r = roomManager.getRoom(roomCode);
                    if (r) {
                        const p = r.getPlayer(playerId);
                        if (p && !p.connected) {
                            console.log(`[Timer] Removing disconnected player ${playerId} from room ${roomCode}`);
                            const left = roomManager.removePlayerFromRoom(roomCode, playerId);
                            if (left) broadcastLeaving(io, roomManager, left);
                        }
                    }
                }, timeoutMs);

                if (!roomManager.disconnectTimers) roomManager.disconnectTimers = new Map();
                roomManager.disconnectTimers.set(playerId, timerId);
            }
        });

        // ═══════════════════════════════════════════════════════════════
        //  Reconnect
        // ═══════════════════════════════════════════════════════════════
        socket.on('reconnect-player', ({ roomCode, playerId, token }, callback) => {
            try {
                const room = roomManager.reconnectPlayer(socket.id, roomCode.toUpperCase(), playerId, token);
                if (!room) return callback?.({ error: 'Your seat is no longer available' });

                if (roomManager.disconnectTimers && roomManager.disconnectTimers.has(playerId)) {
                    clearTimeout(roomManager.disconnectTimers.get(playerId));
                    roomManager.disconnectTimers.delete(playerId);
                }

                socket.join(room.code);

                socket.to(room.code).emit('player-joined', {
                    player: { id: playerId, name: room.getPlayer(playerId)?.name },
                    state: room.getPublicState(),
                });

                const roleInfo = room.phase !== PHASES.LOBBY && room.phase !== PHASES.COUNTDOWN
                    ? room.getRoleInfoForPlayer(playerId)
                    : null;

                callback?.({
                    success: true,
                    state: room.getPublicState(),
                    roleInfo,
                    reveal: room.phase === PHASES.GAME_OVER ? room.getFullReveal() : null,
                });
            } catch (err) {
                callback?.({ error: err.message });
            }
        });
    });
}

module.exports = setupSocketHandlers;
