import React, { createContext, useContext, useReducer, useEffect, useMemo, useRef } from 'react';
import { MIN_PLAYERS } from '../game/rules';
import { aboutLeaving } from '../game/words';
import socket from '../socket';

const GameContext = createContext(null);

// ─── Our seat, kept for when the page is reloaded ─────────────────────
const SESSION = 'avalonSession';

function readSession() {
    try {
        const saved = JSON.parse(sessionStorage.getItem(SESSION));
        return saved?.roomCode && saved?.playerId ? saved : null;
    } catch {
        return null;
    }
}

function saveSession({ roomCode, playerId, token }) {
    try {
        sessionStorage.setItem(SESSION, JSON.stringify({ roomCode, playerId, token }));
    } catch {
        // Storage can be blocked. Then a reload loses the seat, but the game still works
    }
}

function forgetSession() {
    try {
        sessionStorage.removeItem(SESSION);
    } catch {
        // See saveSession
    }
}

// ─── State ────────────────────────────────────────────────────────────
// Cleared whenever a game starts or ends, so nothing of the last one is left
const freshGame = {
    roleInfo: null,
    voteResult: null,
    assassinationResult: null,
    fullReveal: null,
    // A moment that is still playing on screen after the server has moved on: 'vote' | 'strike' | null
    showingResult: null,
    // null means we came back in the middle and don't know yet
    readyCount: 0,
    votedCount: 0,
    questSubmittedCount: 0,
    // True once we did what this phase asks of us: voted, played a card, said we are ready
    acted: false,
};

const initialState = {
    connected: false,
    rejoining: false, // we have a seat, and are waiting to hear whether it is still ours
    notice: null, // { text }: something to tell the player for a few seconds
    playerId: null,
    token: null, // proves to the server that this seat is ours. Never show or share it
    roomCode: null,
    // Sent by the server, see getPublicState() in server/src/Room.js
    phase: null,
    players: [],
    gone: [], // who left during this game: { id, name }
    hostId: null,
    enabledRoles: {},
    currentLeader: null,
    currentQuestIndex: 0,
    currentQuestReveal: null,
    rejectionTrack: 0,
    maxRejections: 5,
    questResults: [],
    playerCount: 0,
    questTeamSizes: [],
    proposedTeam: [],
    voteHistory: [],
    calledOffTeams: 0,
    gameNumber: 0,
    winner: null,
    winReason: null,
    miniGameEnabled: true,
    ...freshGame,
};

// The same turn means that what we did still counts. The phase alone does not tell, because a whole round
// can go by while we are offline
const turn = (s) => [s.gameNumber, s.phase, s.voteHistory.length, s.questResults.length, s.calledOffTeams].join();

function reducer(state, action) {
    switch (action.type) {
        case 'SET':
            return { ...state, ...action.payload };
        case 'UPDATE_STATE': {
            // After leaving, an update can still be on its way to us
            if (!state.roomCode) return state;
            // The server always sends every field. null means empty, so it has to replace the old value
            const next = { ...state, ...action.payload };
            return { ...next, acted: state.acted && turn(next) === turn(state) };
        }
        case 'RESET':
            return { ...initialState, connected: state.connected, notice: action.payload || null };
        default:
            return state;
    }
}

const start = () => ({ ...initialState, rejoining: Boolean(readSession()) });

export function GameProvider({ children }) {
    const [state, dispatch] = useReducer(reducer, null, start);
    const stateRef = useRef(state);
    stateRef.current = state;

    // ─── What the server tells us ─────────────────────────────────────
    useEffect(() => {
        const set = (payload) => dispatch({ type: 'SET', payload });
        const update = (payload) => dispatch({ type: 'UPDATE_STATE', payload });
        const tell = (text) => set({ notice: { text } });
        const loseSeat = (text) => {
            forgetSession();
            dispatch({ type: 'RESET', payload: { text } });
        };

        const onConnect = () => {
            set({ connected: true });

            const { roomCode, playerId, token } = stateRef.current;
            const seat = roomCode ? { roomCode, playerId, token } : readSession();
            if (!seat) return;

            socket.emit('reconnect-player', seat, (res) => {
                if (!res?.success) {
                    loseSeat('Your seat is gone. The room was closed, or you were away for too long.');
                    return;
                }
                set({
                    ...seat,
                    rejoining: false,
                    showingResult: null,
                    readyCount: null,
                    votedCount: null,
                    questSubmittedCount: null,
                    ...(res.roleInfo && { roleInfo: res.roleInfo }),
                    ...(res.reveal && { fullReveal: res.reveal }),
                });
                update(res.state);
            });
        };

        const handlers = {
            'connect': onConnect,
            'disconnect': () => set({ connected: false }),
            'player-joined': ({ state: s }) => update(s),
            // outcome: only if they are gone for good. Otherwise they have just lost their connection
            'player-left': ({ state: s, name, outcome }) => {
                const { playerId } = stateRef.current;
                if (playerId && !s.players.some((p) => p.id === playerId)) {
                    loseSeat('You were away for too long, so your seat was given up.');
                    return;
                }
                const text = aboutLeaving(name, outcome, s, playerId);
                if (text) tell(text);
                if (outcome === 'called-off') set({ votedCount: 0, questSubmittedCount: 0 });
                update(s);
            },
            'roles-updated': ({ state: s }) => update(s),
            'game-countdown': ({ state: s }) => {
                set(freshGame);
                update(s);
            },
            'role-reveal': ({ roleInfo, state: s }) => {
                set({ roleInfo });
                update(s);
            },
            'player-ready-update': ({ readyCount }) => set({ readyCount }),
            'phase-change': ({ state: s }) => {
                set({ showingResult: null, votedCount: 0, questSubmittedCount: 0 });
                update(s);
            },
            'team-proposed': ({ state: s }) => update(s),
            'vote-submitted': ({ votedCount }) => set({ votedCount }),
            'vote-result': ({ state: s, ...voteResult }) => {
                set({ voteResult, showingResult: 'vote' });
                update(s);
            },
            'quest-action-submitted': ({ submittedCount }) => set({ questSubmittedCount: submittedCount }),
            'assassination-result': ({ state: s, reveal, ...assassinationResult }) => {
                set({ assassinationResult, fullReveal: reveal, showingResult: 'strike' });
                update(s);
            },
            'game-over': ({ state: s, reveal }) => {
                // After a strike this follows at once, while the strike has yet to play out on screen
                set({ fullReveal: reveal, showingResult: s.winReason.startsWith('merlin') ? 'strike' : null });
                update(s);
            },
            // name: who left, if that is why
            'returned-to-lobby': ({ state: s, name }) => {
                const { phase, playerId } = stateRef.current;
                if (name) {
                    const why = s.players.length < MIN_PLAYERS ? 'too few players are left' : 'there are too many characters for the rest';
                    tell(`${name} left. The game has ended, because ${why}.`);
                } else if (phase && phase !== 'GAME_OVER' && s.hostId !== playerId) {
                    tell('The host ended the game.');
                }
                set(freshGame);
                update(s);
            },
            'minigame-toggled': ({ miniGameEnabled }) => set({ miniGameEnabled }),
        };

        for (const [event, handler] of Object.entries(handlers)) socket.on(event, handler);
        if (socket.connected) onConnect(); // it can be faster than this effect
        return () => {
            for (const [event, handler] of Object.entries(handlers)) socket.off(event, handler);
        };
    }, []);

    // ─── What we tell the server ──────────────────────────────────────
    const actions = useMemo(() => {
        const set = (payload) => dispatch({ type: 'SET', payload });
        const tell = (text) => set({ notice: { text } });

        const send = (event, data = {}, onError) => {
            const fail = (text) => {
                tell(text);
                onError?.();
            };
            // Socket.IO would keep it and send it before we are back in our seat
            if (!socket.connected) return fail('No connection right now. Try again in a moment.');
            socket.timeout(8000).emit(event, data, (lost, res) => {
                if (lost) fail('That did not go through. Try again.');
                else if (res?.error) fail(res.error);
            });
        };

        // Something the game waits for. The screen changes at once, and back again if it did not work
        const act = (event, data) => {
            set({ acted: true });
            send(event, data, () => set({ acted: false }));
        };

        // Waits for a server that is still waking up. onError gets the text to show in the form
        const enter = (event, data, onError) => {
            socket.timeout(60000).emit(event, data, (lost, res) => {
                if (lost) return onError('The game server did not answer. Try again.');
                if (res.error) return onError(res.error);
                const { roomCode, playerId, token } = res;
                saveSession(res);
                set({ roomCode, playerId, token, notice: null });
                dispatch({ type: 'UPDATE_STATE', payload: res.state });
            });
        };

        return {
            createRoom: (playerName, onError) => enter('create-room', { playerName }, onError),
            joinRoom: (roomCode, playerName, onError) => enter('join-room', { roomCode, playerName }, onError),
            leaveRoom: () => {
                forgetSession();
                socket.emit('leave-room', {}, () => { });
                dispatch({ type: 'RESET' });
            },

            playerReady: () => act('player-ready'),
            proposeTeam: (team) => act('propose-team', { team }),
            submitVote: (vote) => act('submit-vote', { vote }),
            submitQuestAction: (action) => act('submit-quest-action', { action }),
            assassinate: (targetId) => act('assassinate', { targetId }),

            // Host only
            toggleRole: (roleKey) => send('toggle-role', { roleKey }),
            startGame: () => send('start-game'),
            restartGame: () => send('restart-game'),
            returnToLobby: () => send('return-to-lobby'),
            endGame: () => send('end-game'),
            removePlayer: (playerId) => send('remove-player', { playerId }),
            toggleMiniGame: () => send('toggle-minigame'),

            tell,
            clearNotice: () => set({ notice: null }),
            clearShowingResult: () => set({ showingResult: null }),
        };
    }, []);

    const value = {
        ...state,
        ...actions,
        isHost: state.playerId !== null && state.playerId === state.hostId,
        isLeader: state.currentLeader?.id === state.playerId,
        isOnQuestTeam: state.proposedTeam.includes(state.playerId),
    };

    return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
    const ctx = useContext(GameContext);
    if (!ctx) throw new Error('useGame must be used within a GameProvider');
    return ctx;
}
