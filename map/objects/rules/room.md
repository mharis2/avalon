---
type: object
title: Room
cluster: rules
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 718446b
entity: server/src/Room.js
description: One game's state and rules, and every number that is written in more than one place
---

# Room

One game table: its players, its settings and the whole state of the game being played. A lobby is not a separate thing, just a room whose phase is `LOBBY`.

## Why this shape

The work is split three ways. [gameLogic.js](../../../server/src/gameLogic.js) has plain functions for the rules. `Room` in [Room.js](../../../server/src/Room.js) holds the state and checks who may do what. [socketHandlers.js](../../../server/src/socketHandlers.js) does the timing and the sending. `Room` never waits and never sends, so the rules can be run and tested without a server.

## Shape

- A method throws an `Error` when a move is not allowed. The socket handler catches it and answers the player with `{ error }`.
- `resolveQuest()` decides the result, and `finishQuestReveal()` moves the game on once players have seen it.
- `resolveQuest()` moves `currentQuestIndex` on before the cards are shown. The index counts from 0, so during `QUEST_REVEAL` the quest on screen is number `currentQuestIndex`, not `currentQuestIndex + 1`.
- `resolveQuest()` sorts the cards so that fails come last. That builds suspense, and it also hides who played what, because the order says nothing about the order of play.
- `playerLeaves()` takes someone out of a running game, and returns in a word what that means for the others. [quest-round](../../processes/quest-round.md) has the rules for it. Quest sizes, the two-fail rule and the vote majority then go by the players who are left.
- `isMissing()` says whether the game is waiting for a player who is offline.

### Numbers that are written in more than one place

For each number, the code named first decides what happens in the game. The places listed under it only show or explain the number, but players will notice one that is left behind. Some cards in this map mention these numbers too, so search `map/` as well.

The client keeps its copies in [rules.js](../../../client/src/game/rules.js), and only uses them to show the rules. Some numbers are also words in a sentence, and those are easy to miss.

**5 rejected teams in a row end the game.** Decided by a plain `5` in `checkWinCondition()` in gameLogic.js. Also in:

- constants.js: `MAX_REJECTIONS`, the total that players see
- GameContext.jsx: the starting value of `maxRejections`
- VoteResult.jsx, RulesDrawer.jsx and `WIN_REASONS` in rules.js: "fifth" and "five" in their texts

**Good and Evil seats for each player count.** Decided by `PLAYER_DISTRIBUTION` in constants.js. Also in:

- rules.js: `SIDES`, which the lobby and the rules show

**Quest team sizes.** Decided by `QUEST_TEAM_SIZES` in constants.js. Also in:

- rules.js: `TEAM_SIZES`, which the rules show. The game itself uses the server's numbers

**Quest 4 needs two fails with 7 or more players.** Decided by `TWO_FAIL_QUEST_INDEX` and `TWO_FAIL_MIN_PLAYERS` in constants.js. Also in:

- rules.js: `needsTwoFails()`, which every screen uses
- RulesDrawer.jsx: "With seven or more players, quest 4…"

**3 quests decide the game.** Decided by a plain `3`, twice, in `checkWinCondition()`. Also in:

- rules.js: `WIN_REASONS`, and the Assassin's line in `ROLES`
- Assassination.jsx, RoleText.jsx and RulesDrawer.jsx: "three" in their texts
- gameLogic.js: the Assassin's description in `getRoleInfo()`

**5 to 10 players.** The 5 is decided by `MIN_PLAYERS` in constants.js, and the 10 by a plain `10` in `startGame()` and `addPlayer()` in Room.js. Also in:

- rules.js: `MIN_PLAYERS` and `MAX_PLAYERS`, which every screen uses
- Players.jsx and water.js: colors and drops for ten players. See [lake](../screens/lake.md)

## Connected to

- **owns:** [phase](phase.md), [role](role.md)
- **owned-by:** [room-manager](room-manager.md)
- **joins:** [public-state](../wire/public-state.md), the part of a room that players may see
- **looks-like-but-is-not:** a Socket.IO room, which is the group of connections that hear a message. The two share the same code

## If you change this

- **Hits:**
  - Any number above: every place listed under it.
  - A field that players should see: `getPublicState()`, then the steps in [public-state](../wire/public-state.md).
  - `resetForNewGame()`: every waiting timer relies on it to raise `gameNumber`. See [quest-round](../../processes/quest-round.md).
  - A new field for one game: `resetForNewGame()` has to clear it.
  - `playerLeaves()`: [quest-round](../../processes/quest-round.md) and [reconnect](../../processes/reconnect.md).
- **Does not hit:** [room-manager](room-manager.md), which knows nothing about the rules.
