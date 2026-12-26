---
type: object
title: Phase
cluster: rules
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 718446b
entity: server/src/constants.js
description: The nine steps a game moves through, and what moves it from one to the next
---

# Phase

The step a game is in. The server keeps it in `room.phase`, and the client picks its screen from it.

## Why this shape

Only the server changes the phase, and clients show whatever they were last told, so everyone sees the same step at the same time. The price is that anything timed on screen has to be timed on the server as well, because the server decides when to move on.

## Shape

| Phase | What happens | What ends it |
|---|---|---|
| `LOBBY` | players join and the host picks roles | the host starts the game |
| `COUNTDOWN` | 3, 2, 1, Go | a server timer |
| `ROLE_REVEAL` | each player sees their own role | the last player says that they know their role |
| `TEAM_PROPOSAL` | the leader picks a team | the leader proposes it |
| `VOTING` | everyone votes on the team | the last vote arrives |
| `QUEST` | team members each play a card | the last card arrives |
| `QUEST_REVEAL` | the cards are turned over | a server timer |
| `ASSASSINATION` | the Assassin picks who they think Merlin is | the Assassin confirms, or leaves |
| `GAME_OVER` | the winner and all roles are shown | the host restarts, or returns to the lobby |

The names are in `PHASES` in [constants.js](../../../server/src/constants.js). Only methods of `Room` in [Room.js](../../../server/src/Room.js) set the phase. The timers in [socketHandlers.js](../../../server/src/socketHandlers.js) call them.

**When someone leaves**, a phase can end early or start over. [quest-round](../../processes/quest-round.md) lists what happens in each.

**Two moments have no phase**, because the server has already moved on when players see them. The vote result plays until the next `phase-change` or `game-over`. The strike at Merlin plays when the game is over on the server, and the client ends it by itself. [game-board](../screens/game-board.md) explains how.

## Connected to

- **owned-by:** [room](room.md)
- **joins:** [app-shell](../screens/app-shell.md), which turns the phase into a screen, and [start-game](../../processes/start-game.md) and [quest-round](../../processes/quest-round.md), which follow the order in detail
- **looks-like-but-is-not:** `showingResult` in the client's store, which only says that one of those two moments is on screen

## If you change this

- **Hits:**
  - A new or renamed phase needs a case in [GameBoard.jsx](../../../client/src/components/GameBoard.jsx), or in `Screen` in [App.jsx](../../../client/src/App.jsx) if it comes before the first round. A phase that neither knows shows the game over screen.
  - If players have to do something in it, add it to `useTurn()`, which the [mini-game](../screens/mini-game.md) uses. If nobody should miss it, add it to `bigMoment` in [app-shell](../screens/app-shell.md).
  - If the game waits for players in it, or it matters who leaves during it, add it to `isMissing()` and `playerLeaves()` in Room.js.
  - `LOBBY` and `COUNTDOWN` are treated differently from the rest in [reconnect](../../processes/reconnect.md).
  - `server/testLogic.js` plays through the phases and has to know each one. A new phase makes it stop with "Game looped infinitely" until it gets a step of its own.
- **Does not hit:** [socket-events](../wire/socket-events.md). `phase-change` carries any phase, so a new one needs no new event.
