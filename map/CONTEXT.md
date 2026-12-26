# How to use the map

- **To change something**, start at [effects/CONTEXT.md](effects/CONTEXT.md). Open the cards it names and read "If you change this" in each before you edit.
- **To learn a part**, open its card from [AGENTS.md](AGENTS.md). One card should be enough, and its "Connected to" section says where to go next.
- **To rely on a detail**, read the code the card points to. `verified` in a card's header means that its claims were read in the code on that date. "Confirmed by running" in the text means that the behavior was also seen happening. The code may have moved on since. When the two disagree, the code is right and the card needs fixing.

[_meta/schema.md](_meta/schema.md) explains the card format and how to add a card.

## Live, leftover and ghost

- **live**: the running game uses it. Every card describes something live.
- **leftover**: a file that is still in the repo but is no longer part of the game or its working tests.
- **ghost**: a name in the code that looks as if it does something and does not.

Building on a leftover or a ghost is wasted work, so they are listed here.

### Leftover files

| File | What it is |
|---|---|
| `client/temp_gameboard.cjs` | an old compiled copy of the game board, 8,717 generated lines. Searches in `client/` hit it, so leave it out of them |
| `client/test_runner.cjs` | generated together with it. It stops with an error |
| `client/test-render.js` | the script that generates those two |
| `server/testBots.js` | bots for an older server, on port 3000 with `game-state` events |
| `server/testQuestReveal.js` | waits for a `quest-result` event that the server no longer sends. `server/test_quest_reveal.js` does the job now |
| `server/test_room_shuffle.js` | an early check that breaks today's team rules, so it stops with an error |
| `server/test_shuffle.js` | prints a few shuffled lists and checks nothing |
| `server/out.log`, `server/test.log`, `server/test_out.log`, `server/test_out3.log`, `server/testbots.log` | output from old test runs |

### Ghosts

| Name | Where | Why it does nothing |
|---|---|---|
| `SPECIAL_ROLES`, `ROLE_DEPENDENCIES` | [constants.js](../server/src/constants.js) | nothing imports them. The real pairing rule is `toggleRole()` in [Room.js](../server/src/Room.js), and it is different: Percival and Morgana are a pair |
| `advance-phase` | [socketHandlers.js](../server/src/socketHandlers.js) | the server listens for it, but no client sends it |
| `uuidv4` | first line of [socketHandlers.js](../server/src/socketHandlers.js) | Node's `crypto` has no `v4`, so it is `undefined`. `generateId()` makes the IDs |
| `shuffle` in `Room.js` | the imports of [Room.js](../server/src/Room.js) | imported but not used there. `assignRoles()` in [gameLogic.js](../server/src/gameLogic.js) does the shuffling |
| `code`, `currentQuestTeamSize`, `countdownStartTime` | `getPublicState()` in [Room.js](../server/src/Room.js) | the server sends them, but no component reads them |
| `description` in `roleInfo` | `getRoleInfo()` in [gameLogic.js](../server/src/gameLogic.js) | the client has its own texts, in [RoleText.jsx](../client/src/components/RoleText.jsx) |
