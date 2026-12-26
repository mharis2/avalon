---
type: object
title: Game context
cluster: wire
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 718446b
entity: client/src/context/GameContext.jsx
description: The client's one store, how it handles server messages, and useGame()
---

# Game context

The client's one store, in [GameContext.jsx](../../../client/src/context/GameContext.jsx). `GameProvider` listens to every socket event and keeps the results. Any component can call `useGame()` to read them or to act.

## Why this shape

The server sends whole snapshots, so one reducer that copies them in is enough, and no screen has to fetch anything. This is also the only file that imports the socket, so there is one place to look when a message goes missing.

## Shape

- **`UPDATE_STATE`** copies in a whole [public state](public-state.md). The server always sends every field, so `null` means empty and replaces the old value.
- **`freshGame`** lists everything that belongs to one game and is not in the snapshot: your role, the results that are playing, the counts, and what you have done. It is reset when a game starts and when everyone returns to the lobby.
- **`value`** adds the actions, and `isHost`, `isLeader` and `isOnQuestTeam`.
- `roomCode`, `playerId` and `token` are also saved in `sessionStorage`, under `avalonSession`, so that a refresh can find its seat. The token proves to the server that the seat is ours, so no screen should show it. [reconnect](../../processes/reconnect.md) explains what that covers.

### Things to know before using it

- **`acted`** is true once you have done what the current step asks of you: voted, played a card, proposed a team, struck, or said that you know your role. It goes back to false by itself when `turn()` changes: another phase, vote, quest or game, or a team that was called off. The phase alone is not enough, because someone who is offline can miss a whole round and come back in the same phase. After a refresh it is false, even if you had already acted.
- **`showingResult`** is `'vote'` or `'strike'` while such a moment plays, although the server has already moved on. See [game-board](../screens/game-board.md).
- **`readyCount`, `votedCount` and `questSubmittedCount` can be `null`.** That means we came back in the middle and don't know yet. Screens then leave the count out.
- **Three ways to send:** `act()` for something the game waits for (the screen changes at once, and back again if it fails), `send()` for the rest, and `enter()` for creating and joining a room, which waits up to a minute. If one fails, `act()` and `send()` show the reason as a message.
- **Every update re-renders every component that calls `useGame()`**, because `value` is a new object each time. That costs little, because nothing that moves on every frame goes through React.
- `code`, `currentQuestTeamSize` and `countdownStartTime` arrive with the snapshot, but no component reads them.

## Connected to

- **joins:** [socket-events](socket-events.md), [public-state](public-state.md), and nearly every component
- **looks-like-but-is-not:** the state inside a component, such as the players a leader has picked so far. That is lost when the screen changes or the page is refreshed

## If you change this

- **Hits:**
  - Renaming or removing a field: every component that reads it through `useGame()`.
  - A new field that belongs to one game: put it in `freshGame`, or the next game starts with the old value.
  - A new event from the server: a line in `handlers`. It is added and removed from there, which matters because React runs that effect twice in development.
  - Saving the session somewhere else: [reconnect](../../processes/reconnect.md), and the trick of playing several players in several tabs in [run-and-check](../../processes/run-and-check.md).
- **Does not hit:** the [lake](../screens/lake.md), which only hears from the components.
