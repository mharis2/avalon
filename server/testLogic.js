const assert = require('assert');
const Room = require('./src/Room');
const { PHASES, TEAM_GOOD, TEAM_EVIL, QUEST_TEAM_SIZES } = require('./src/constants');

function runTest(playerCount) {
    console.log(`\n--- Running Simulation for ${playerCount} Players ---`);
    let room = new Room('TEST', { id: 'p0', name: 'Player 0' });

    for (let i = 1; i < playerCount; i++) {
        room.addPlayer({ id: `p${i}`, name: `Player ${i}` });
    }

    room.startGame();
    assert.strictEqual(room.phase, PHASES.COUNTDOWN);

    room.transitionToRoleReveal();
    assert.strictEqual(room.phase, PHASES.ROLE_REVEAL);

    room.transitionToTeamProposal();
    assert.strictEqual(room.phase, PHASES.TEAM_PROPOSAL);

    let maxIters = 1000;
    while (room.phase !== PHASES.GAME_OVER && maxIters > 0) {
        maxIters--;
        if (room.phase === PHASES.TEAM_PROPOSAL) {
            const leader = room.getCurrentLeader();
            const required = room.getCurrentQuestTeamSize();
            // Propose first `required` players
            const team = room.players.slice(0, required).map(p => p.id);
            room.proposeTeam(leader.id, team);
            assert.strictEqual(room.phase, PHASES.VOTING);
        } else if (room.phase === PHASES.VOTING) {
            // Everyone approves to make sure it passes
            room.players.forEach(p => {
                room.submitVote(p.id, 'approve');
            });
            const result = room.resolveVotes();
            if (result.approved) {
                assert.strictEqual(room.phase, PHASES.QUEST);
            } else {
                if (room.phase !== PHASES.GAME_OVER) {
                    assert.strictEqual(room.phase, PHASES.TEAM_PROPOSAL);
                }
            }
        } else if (room.phase === PHASES.QUEST) {
            const team = room.proposedTeam;
            team.forEach(id => {
                const role = room.roleAssignments[id];
                // Good must play success, Evil plays fail to test both
                if (role.team === TEAM_GOOD) {
                    room.submitQuestAction(id, 'success');
                } else {
                    room.submitQuestAction(id, 'fail');
                }
            });
            assert.strictEqual(room.allQuestActionsIn(), true, "Should have all actions in");
            room.resolveQuest();
            assert.strictEqual(room.phase, PHASES.QUEST_REVEAL);
        } else if (room.phase === PHASES.QUEST_REVEAL) {
            // On the server a timer does this, once players have seen the cards
            room.finishQuestReveal();
        } else if (room.phase === PHASES.ASSASSINATION) {
            // Find assassin
            const assassin = room.players.find(p => room.roleAssignments[p.id].key === 'assassin');
            const target = room.players.find(p => room.roleAssignments[p.id].key === 'merlin');
            room.assassinate(assassin.id, target.id);
        }
    }

    if (maxIters === 0) {
        throw new Error("Game looped infinitely without finishing!");
    }
    console.log(`Game over successfully for ${playerCount} players. Winner: ${room.winner}. Reason: ${room.winReason}`);
}

function randomSim(playerCount, iterations) {
    let failed = 0;
    for (let i = 0; i < iterations; i++) {
        try {
            let room = new Room('TEST', { id: 'p0', name: 'Player 0' });
            for (let j = 1; j < playerCount; j++) {
                room.addPlayer({ id: `p${j}`, name: `Player ${j}` });
            }
            room.startGame();
            room.transitionToTeamProposal();

            let iters = 0;
            while (room.phase !== PHASES.GAME_OVER && iters < 200) {
                iters++;
                if (room.phase === PHASES.TEAM_PROPOSAL) {
                    const leader = room.getCurrentLeader();
                    const required = room.getCurrentQuestTeamSize();
                    // Random team
                    let shuffled = [...room.players].sort(() => 0.5 - Math.random());
                    let team = shuffled.slice(0, required).map(p => p.id);
                    room.proposeTeam(leader.id, team);
                } else if (room.phase === PHASES.VOTING) {
                    room.players.forEach(p => {
                        let v = Math.random() > 0.5 ? 'approve' : 'reject';
                        room.submitVote(p.id, v);
                    });
                    room.resolveVotes();
                } else if (room.phase === PHASES.QUEST) {
                    room.proposedTeam.forEach(id => {
                        const role = room.roleAssignments[id];
                        if (role.team === TEAM_GOOD) {
                            room.submitQuestAction(id, 'success');
                        } else {
                            let action = Math.random() > 0.5 ? 'success' : 'fail';
                            room.submitQuestAction(id, action);
                        }
                    });
                    room.resolveQuest();
                } else if (room.phase === PHASES.QUEST_REVEAL) {
                    room.finishQuestReveal();
                } else if (room.phase === PHASES.ASSASSINATION) {
                    const assassin = room.players.find(p => room.roleAssignments[p.id].key === 'assassin');
                    let target = room.players.filter(p => p.id !== assassin.id)[Math.floor(Math.random() * (playerCount - 1))];
                    room.assassinate(assassin.id, target.id);
                }
            }
            if (iters >= 200) {
                console.log("Game stuck!");
                failed++;
            }
        } catch (e) {
            console.error("Error in random sim:", e);
            failed++;
        }
    }
    console.log(`Simulated ${iterations} games of ${playerCount} players. Failed: ${failed}`);
    assert.strictEqual(failed, 0, `${failed} random games of ${playerCount} players failed`);
}

for (let i = 5; i <= 10; i++) {
    runTest(i);
    randomSim(i, 1000);
}

// Test Good playing fail
console.log("\n--- Testing Edge Cases ---");
let room = new Room('TEST', { id: 'p0', name: 'Host' });
room.addPlayer({ id: 'p1', name: 'p1' });
room.addPlayer({ id: 'p2', name: 'p2' });
room.addPlayer({ id: 'p3', name: 'p3' });
room.addPlayer({ id: 'p4', name: 'p4' });
room.startGame();
room.transitionToTeamProposal();
// Propose a team with at least one Good player on it
const goodPlayer = room.players.find(p => room.roleAssignments[p.id].team === TEAM_GOOD).id;
const teammate = room.players.find(p => p.id !== goodPlayer).id;
room.proposeTeam(room.getCurrentLeader().id, [goodPlayer, teammate]);
room.players.forEach(p => room.submitVote(p.id, 'approve'));
room.resolveVotes();
assert.strictEqual(room.phase, PHASES.QUEST);

try {
    room.submitQuestAction(goodPlayer, 'fail');
    assert.fail("Good player should not be able to play fail");
} catch (e) {
    if (e.message !== 'Good players must play Success') {
        throw e;
    }
}
room.submitQuestAction(goodPlayer, 'success');
console.log("Edge Cases Passed!");

// ─── Someone leaves in the middle ─────────────────────────────────────
console.log("\n--- Testing Players Who Leave ---");

// A running game, waiting for the first team. The players are p0, p1 and so on, and p0 leads
function startedGame(playerCount) {
    const game = new Room('TEST', { id: 'p0', name: 'Player 0' });
    for (let i = 1; i < playerCount; i++) game.addPlayer({ id: `p${i}`, name: `Player ${i}` });
    game.startGame();
    game.transitionToRoleReveal();
    game.transitionToTeamProposal();
    game.currentLeaderIndex = 0;
    return game;
}
const leaderOf = game => game.getCurrentLeader().id;
const holderOf = (game, key) => Object.keys(game.roleAssignments).find(id => game.roleAssignments[id].key === key);
function sendTeam(game, team) {
    game.proposeTeam(leaderOf(game), team);
    game.players.forEach(p => game.submitVote(p.id, 'approve'));
    game.resolveVotes();
    assert.strictEqual(game.phase, PHASES.QUEST);
}
function passQuests(game, count) {
    for (let i = 0; i < count; i++) {
        sendTeam(game, game.players.slice(0, game.getCurrentQuestTeamSize()).map(p => p.id));
        game.proposedTeam.forEach(id => game.submitQuestAction(id, 'success'));
        game.resolveQuest();
        game.finishQuestReveal();
    }
}

// During a vote: called off, no rejection, and the next player leads
let g = startedGame(7);
g.rejectionTrack = 2;
g.proposeTeam('p0', ['p1', 'p2']);
g.submitVote('p0', 'approve');
g.submitVote('p3', 'reject');
assert.strictEqual(g.playerLeaves('p3'), 'called-off');
assert.strictEqual(g.phase, PHASES.TEAM_PROPOSAL);
assert.strictEqual(g.rejectionTrack, 2, 'a team that is called off is not a rejection');
assert.strictEqual(leaderOf(g), 'p1');
assert.deepStrictEqual([g.votes, g.proposedTeam, g.voteHistory], [{}, [], []]);

// The leader leaves: the crown moves on by one, not by two, also from the end of the list
for (const [leader, next] of [['p2', 'p3'], ['p6', 'p0']]) {
    g = startedGame(7);
    g.currentLeaderIndex = Number(leader[1]);
    g.proposeTeam(leader, ['p1', 'p4']);
    assert.strictEqual(g.playerLeaves(leader), 'called-off');
    assert.strictEqual(leaderOf(g), next);

    g = startedGame(7);
    g.currentLeaderIndex = Number(leader[1]);
    assert.strictEqual(g.playerLeaves(leader), 'crown');
    assert.strictEqual(leaderOf(g), next);
}

// Someone else leaves while the leader is choosing: the leader stays, and the team gets its new size
g = startedGame(7);
g.currentLeaderIndex = 3;
g.currentQuestIndex = 3;
assert.strictEqual(g.getCurrentQuestTeamSize(), 4);
assert.strictEqual(g.playerLeaves('p1'), 'goes-on');
assert.strictEqual(leaderOf(g), 'p3');
assert.strictEqual(g.getCurrentQuestTeamSize(), 3);

// On a quest: called off only if a card is missing
g = startedGame(7);
sendTeam(g, ['p1', 'p2']);
g.submitQuestAction('p1', 'success');
assert.strictEqual(g.playerLeaves('p2'), 'called-off');
assert.deepStrictEqual([g.questResults, g.currentQuestIndex, g.voteHistory[0].calledOff], [[], 0, true]);
assert.strictEqual(leaderOf(g), 'p1');

g = startedGame(7);
sendTeam(g, ['p0', 'p2']);
g.submitQuestAction('p0', 'success');
assert.strictEqual(g.playerLeaves('p0'), 'goes-on');
g.submitQuestAction('p2', 'success');
assert.strictEqual(g.allQuestActionsIn(), true);
g.resolveQuest();
g.finishQuestReveal();
assert.strictEqual(g.questResults[0].passed, true);
assert.strictEqual(leaderOf(g), 'p1', 'the crown moves on by one when the leader left during the quest');

// Quest 4 keeps its rule when the seventh player leaves during it
g = startedGame(7);
g.currentQuestIndex = 3;
g.questResults = [true, false, true].map(passed => ({ passed }));
const evil = g.players.filter(p => g.roleAssignments[p.id].team === TEAM_EVIL)[0].id;
const team4 = [evil, ...g.players.map(p => p.id).filter(id => id !== evil).slice(0, 3)];
sendTeam(g, team4);
g.playerLeaves(g.players.find(p => !team4.includes(p.id)).id);
team4.forEach(id => g.submitQuestAction(id, id === evil ? 'fail' : 'success'));
g.resolveQuest();
assert.strictEqual(g.questResults[3].passed, true, 'one Fail is not enough');

// Before the first team the roles are dealt again, and with fewer than five players it is over
g = startedGame(6);
g.phase = PHASES.ROLE_REVEAL;
assert.strictEqual(g.playerLeaves('p5'), 'again');
assert.strictEqual(startedGame(5).playerLeaves('p4'), 'ended');

// Merlin cannot get away by leaving, not even long before the strike
for (const early of [true, false]) {
    g = startedGame(6);
    const merlin = holderOf(g, 'merlin');
    if (early) assert.strictEqual(['goes-on', 'crown'].includes(g.playerLeaves(merlin)), true);
    passQuests(g, 3);
    if (!early) assert.strictEqual(g.playerLeaves(merlin), 'goes-on');
    assert.strictEqual(g.phase, PHASES.ASSASSINATION);
    g.assassinate(holderOf(g, 'assassin'), merlin);
    assert.strictEqual(g.winner, TEAM_EVIL);
    assert.strictEqual(g.getFullReveal().roleAssignments[merlin].playerName, `Player ${merlin[1]}`);
    g.resetForNewGame();
    assert.strictEqual(g.players.length, 5, 'the next game starts without them');
}

// Without the Assassin nobody can strike
for (const early of [true, false]) {
    g = startedGame(6);
    const assassin = holderOf(g, 'assassin');
    if (early) g.playerLeaves(assassin);
    passQuests(g, 3);
    if (!early) assert.strictEqual(g.playerLeaves(assassin), 'won');
    assert.deepStrictEqual([g.phase, g.winner, g.winReason], [PHASES.GAME_OVER, TEAM_GOOD, 'assassin_gone']);
    assert.strictEqual(g.playerLeaves(g.hostId), 'over');
    assert.notStrictEqual(g.getPlayer(g.hostId).gone, true, 'the host is someone who is here');
}

// Whole random games in which players leave at any moment. None may get stuck
function leavingSim(playerCount, iterations) {
    const outcomes = {};
    const chance = () => Math.random() > 0.5;
    for (let i = 0; i < iterations; i++) {
        const game = startedGame(playerCount);
        let ended = false;
        // Someone may leave here. Returns true if the round cannot go on as it was
        const maybeLeaves = () => {
            if (ended || Math.random() > 0.06) return ended;
            const here = game.players.filter(p => !p.gone);
            if (here.length === 1) return false;
            const before = { phase: game.phase, track: game.rejectionTrack };
            const outcome = game.playerLeaves(here[Math.floor(Math.random() * here.length)].id);
            outcomes[outcome] = (outcomes[outcome] || 0) + 1;
            ended = outcome === 'ended';
            if (ended) return true;
            assert.ok(game.players.some(p => p.id === game.hostId && !p.gone), 'the host is here');
            assert.ok(game.players.includes(game.getCurrentLeader()), 'there is a leader');
            assert.strictEqual(game.rejectionTrack, before.track);
            game.getPublicState();
            return game.phase !== before.phase;
        };
        let steps = 0;
        while (!ended && game.phase !== PHASES.GAME_OVER) {
            assert.ok(++steps < 300, `stuck in ${game.phase}`);
            if (maybeLeaves()) continue;
            if (game.phase === PHASES.TEAM_PROPOSAL) {
                const shuffled = [...game.players].sort(() => 0.5 - Math.random());
                game.proposeTeam(leaderOf(game), shuffled.slice(0, game.getCurrentQuestTeamSize()).map(p => p.id));
            } else if (game.phase === PHASES.VOTING) {
                for (const { id } of [...game.players]) {
                    if (maybeLeaves()) break;
                    game.submitVote(id, chance() ? 'approve' : 'reject');
                }
                if (ended || game.phase !== PHASES.VOTING) continue;
                assert.strictEqual(game.allVotesIn(), true);
                game.resolveVotes();
            } else if (game.phase === PHASES.QUEST) {
                for (const id of [...game.proposedTeam]) {
                    if (maybeLeaves()) break;
                    if (!game.getPlayer(id)) continue;
                    game.submitQuestAction(id, game.roleAssignments[id].team === TEAM_EVIL && chance() ? 'fail' : 'success');
                }
                if (ended || game.phase !== PHASES.QUEST) continue;
                assert.strictEqual(game.allQuestActionsIn(), true);
                game.resolveQuest();
            } else if (game.phase === PHASES.QUEST_REVEAL) {
                game.finishQuestReveal();
            } else {
                const target = game.players[Math.floor(Math.random() * game.players.length)];
                game.assassinate(holderOf(game, 'assassin'), target.id);
            }
        }
    }
    console.log(`Simulated ${iterations} games of ${playerCount} players who may leave: ${JSON.stringify(outcomes)}`);
}
for (let i = 5; i <= 10; i++) leavingSim(i, 1000);
console.log("Leaving Passed!");
