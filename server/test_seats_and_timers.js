// Checks three things that only show up on a running server:
//   1. A seat can only be reclaimed with its own token, so nobody can read another player's role.
//   2. A game that was ended stays ended. No leftover timer pushes the room into the next phase.
//   3. When someone leaves in the middle of a round, everyone hears what it means, and the game goes on.
//
// Run: node server/test_seats_and_timers.js
// It starts its own server on a spare port, takes about 25 seconds and writes no files.
const { spawn } = require('child_process');
const path = require('path');
const { io } = require('socket.io-client');

const PORT = process.env.TEST_PORT || 3911;
const URL = `http://localhost:${PORT}`;
const TIME_LIMIT_MS = 60000;

const server = spawn(process.execPath, [path.join(__dirname, 'src/index.js')], {
    stdio: 'ignore',
    env: { ...process.env, PORT },
});

let failures = 0;
function check(ok, text) {
    console.log(`${ok ? '  ok    ' : '  FAILED'} ${text}`);
    if (!ok) failures++;
}
function finish(code) {
    server.kill();
    process.exit(code);
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const ask = (socket, event, data = {}) => new Promise(resolve => socket.emit(event, data, resolve));
const next = (socket, event, matches = () => true) => new Promise(resolve => {
    const handler = data => {
        if (!matches(data)) return;
        socket.off(event, handler);
        resolve(data);
    };
    socket.on(event, handler);
});
const nextPhase = (socket, phase) => next(socket, 'phase-change', d => d.phase === phase);

async function connect() {
    const socket = io(URL, { forceNew: true });
    await next(socket, 'connect');
    return socket;
}

async function openTable(size) {
    const sockets = await Promise.all(Array.from({ length: size }, connect));
    const seats = [await ask(sockets[0], 'create-room', { playerName: 'P0' })];
    for (let i = 1; i < size; i++) {
        seats.push(await ask(sockets[i], 'join-room', { roomCode: seats[0].roomCode, playerName: `P${i}` }));
    }
    return { sockets, seats, code: seats[0].roomCode };
}

async function dealRoles({ sockets }) {
    const roles = sockets.map(s => next(s, 'role-reveal'));
    await ask(sockets[0], 'start-game');
    return (await Promise.all(roles)).map(r => r.roleInfo);
}

async function testSeats() {
    const table = await openTable(6);
    const roles = await dealRoles(table);
    const { sockets, seats, code } = table;
    const victim = seats[1];

    const thief = await connect();
    const noToken = await ask(thief, 'reconnect-player', { roomCode: code, playerId: victim.playerId });
    check(!noToken.success && !noToken.roleInfo, "another player's ID alone does not give their role");
    const wrongToken = await ask(thief, 'reconnect-player', { roomCode: code, playerId: victim.playerId, token: seats[2].token });
    check(!wrongToken.success && !wrongToken.roleInfo, "a different player's token does not work either");
    const still = await ask(sockets[1], 'player-ready');
    check(still.success === true, 'the real player keeps their seat after those attempts');

    sockets[1].close();
    await wait(200);
    const back = await connect();
    const own = await ask(back, 'reconnect-player', { roomCode: code, playerId: victim.playerId, token: victim.token });
    check(own.success && own.roleInfo?.roleKey === roles[1].roleKey, 'a player with their own token gets their seat and role back');

    const proposed = next(back, 'team-proposed');
    const proposal = nextPhase(back, 'TEAM_PROPOSAL');
    for (const s of [...sockets.filter((_, i) => i !== 1), back]) await ask(s, 'player-ready');
    const { state } = await proposal;
    const bySeat = [...sockets];
    bySeat[1] = back;
    const leader = bySeat[seats.findIndex(s => s.playerId === state.currentLeader.id)];
    await ask(leader, 'propose-team', { team: state.players.slice(0, state.currentQuestTeamSize).map(p => p.id) });
    const seen = JSON.stringify([state, await proposed, own.state]);
    check(seats.every(s => s.token && !seen.includes(s.token)), 'no token is ever sent to the other players');

    await ask(sockets[5], 'leave-room');
    const late = await connect();
    const gone = await ask(late, 'reconnect-player', { roomCode: code, playerId: seats[5].playerId, token: seats[5].token });
    check(!gone.success, 'a player who has left the room cannot walk back in');

    [...sockets, thief, back, late].forEach(s => s.close());
}

async function phaseNow(table, index) {
    const seat = table.seats[index];
    const probe = await connect();
    const res = await ask(probe, 'reconnect-player', { roomCode: table.code, playerId: seat.playerId, token: seat.token });
    probe.close();
    return res.state?.phase;
}

async function testCountdownTimer() {
    const table = await openTable(5);
    await ask(table.sockets[0], 'start-game');
    await ask(table.sockets[0], 'end-game');
    await wait(5000);
    const phase = await phaseNow(table, 4);
    check(phase === 'LOBBY', `a game ended during the countdown stays in the lobby (phase: ${phase})`);
    table.sockets.forEach(s => s.close());
}

async function testRevealTimer() {
    const table = await openTable(5);
    const { sockets, seats } = table;
    await dealRoles(table);
    const proposal = nextPhase(sockets[4], 'TEAM_PROPOSAL');
    for (const s of sockets) await ask(s, 'player-ready');
    const { state } = await proposal;
    const leader = sockets[seats.findIndex(s => s.playerId === state.currentLeader.id)];
    const quest = nextPhase(sockets[4], 'QUEST');
    await ask(leader, 'propose-team', { team: [seats[0].playerId, seats[1].playerId] });
    for (const s of sockets) if (s !== leader) await ask(s, 'submit-vote', { vote: 'approve' });
    await quest;
    const reveal = nextPhase(sockets[4], 'QUEST_REVEAL');
    await ask(sockets[0], 'submit-quest-action', { action: 'success' });
    await ask(sockets[1], 'submit-quest-action', { action: 'success' });
    await reveal;
    await ask(sockets[0], 'end-game');
    await wait(11000);
    const phase = await phaseNow(table, 4);
    check(phase === 'LOBBY', `a game ended during the quest reveal stays in the lobby (phase: ${phase})`);
    sockets.forEach(s => s.close());
}

async function testLeaving() {
    const table = await openTable(7);
    const { sockets, seats, code } = table;
    const nameOf = id => `P${seats.findIndex(s => s.playerId === id)}`;
    const socketOf = id => sockets[seats.findIndex(s => s.playerId === id)];
    await dealRoles(table);
    const proposal = nextPhase(sockets[0], 'TEAM_PROPOSAL');
    for (const s of sockets) await ask(s, 'player-ready');
    let { state } = await proposal;
    // P0 is the host and hears everything, so P0 stays. Everyone else is here in the order of the list
    const others = () => state.players.map(p => p.id).filter(id => id !== seats[0].playerId);
    const after = id => state.players[(state.players.findIndex(p => p.id === id) + 1) % state.players.length].id;

    // Someone presses Leave while the votes come in
    let leader = state.currentLeader.id;
    await ask(socketOf(leader), 'propose-team', { team: others().slice(0, 2) });
    let leaver = others().find(id => id !== leader);
    let expected = after(leader) === leaver ? after(leaver) : after(leader);
    let news = next(sockets[0], 'player-left');
    await ask(socketOf(leaver), 'leave-room');
    let told = await news;
    state = told.state;
    check(told.outcome === 'called-off' && told.name === nameOf(leaver) && state.phase === 'TEAM_PROPOSAL', 'a vote is called off when someone leaves, and the others hear who it was');
    check(state.rejectionTrack === 0 && state.voteHistory.length === 0 && state.currentLeader.id === expected, 'that is not a rejection, and the next player leads');

    // Someone on the quest loses their connection, and the host goes on without them
    leader = state.currentLeader.id;
    leaver = others().find(id => id !== leader);
    expected = after(leader) === leaver ? after(leaver) : after(leader);
    await ask(socketOf(leader), 'propose-team', { team: [seats[0].playerId, leaver] });
    for (const { id } of state.players) if (id !== leader) await ask(socketOf(id), 'submit-vote', { vote: 'approve' });
    await ask(sockets[0], 'submit-quest-action', { action: 'success' });
    const early = await ask(sockets[0], 'remove-player', { playerId: leaver });
    check(early.error === `${nameOf(leaver)} is back`, 'the host cannot remove someone who is connected');
    news = next(sockets[0], 'player-left');
    socketOf(leaver).close();
    ({ state } = await news);
    check(state.phase === 'QUEST' && state.players.filter(p => p.missing).map(p => p.id).join() === leaver, 'everyone sees who the quest is waiting for');
    const guest = await ask(socketOf(others().find(id => id !== leaver)), 'remove-player', { playerId: leaver });
    check(Boolean(guest.error), 'only the host can go on without someone');
    news = next(sockets[0], 'player-left');
    await ask(sockets[0], 'remove-player', { playerId: leaver });
    told = await news;
    state = told.state;
    check(told.outcome === 'called-off' && state.questResults.length === 0 && state.currentLeader.id === expected, 'the quest is called off when the host goes on without them');
    const late = await connect();
    const gone = await ask(late, 'reconnect-player', { roomCode: code, playerId: leaver, token: seats.find(s => s.playerId === leaver).token });
    check(!gone.success, 'whoever was removed cannot come back into the game');

    // Now they are five, and one more leaves
    const lobby = next(sockets[0], 'returned-to-lobby');
    leaver = others()[0];
    await ask(socketOf(leaver), 'leave-room');
    const back = await lobby;
    check(back.name === nameOf(leaver) && back.state.phase === 'LOBBY' && back.state.players.length === 4, 'with fewer than five players everyone goes back to the lobby');

    [...sockets, late].forEach(s => s.close());
}

async function run() {
    setTimeout(() => {
        console.log(`  FAILED  still running after ${TIME_LIMIT_MS / 1000} seconds`);
        finish(1);
    }, TIME_LIMIT_MS);

    for (let i = 0; i < 50; i++) {
        try {
            if ((await fetch(`${URL}/health`)).ok) break;
        } catch { /* not up yet */ }
        await wait(100);
    }

    const results = await Promise.allSettled([testSeats(), testCountdownTimer(), testRevealTimer(), testLeaving()]);
    results.filter(r => r.status === 'rejected').forEach(r => check(false, r.reason.stack));
    console.log(failures ? `${failures} FAILED` : 'ALL PASSED');
    finish(failures ? 1 : 0);
}

run();
