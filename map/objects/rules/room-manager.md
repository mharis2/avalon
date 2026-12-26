---
type: object
title: Room manager
cluster: rules
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 718446b
entity: server/src/RoomManager.js
description: All open rooms, room codes, and which connection belongs to which player
---

# Room manager

Keeps every open room in memory, makes the room codes, and knows which connection belongs to which player. There is one for the whole server, made in [index.js](../../../server/src/index.js).

## Why this shape

A player has to outlive their connection, because a phone that locks or a page that refreshes comes back with a new socket ID. So each player gets a `playerId` that never changes, and `playerRoomMap` ties the current socket ID to it. `reconnectPlayer()` only does so for someone who has the seat's token.

## Shape

The class is in [RoomManager.js](../../../server/src/RoomManager.js).

| Map | From | To |
|---|---|---|
| `rooms` | room code | the `Room` |
| `playerRoomMap` | socket ID | `{ roomCode, playerId }` |
| `deletionTimers` | room code | the timer that deletes a room after 10 minutes with nobody connected |
| `disconnectTimers` | player ID | the timer that gives up a dropped player's seat |

- `disconnectTimers` is not in the constructor. The `disconnect` handler in [socketHandlers.js](../../../server/src/socketHandlers.js) adds it the first time it is needed.
- `leaveRoom()` runs when a connection drops, and keeps the seat. `explicitLeaveRoom()` runs when someone presses Leave, and gives the seat up. It does so through `removePlayerFromRoom()`, which also runs when a seat's time is up or the host goes on without someone.
- A room is deleted at once when the last player gives up their seat. Players who have left but are still shown at the end of a game do not count.
- Room codes are six characters, without I, O, 0 and 1, which are easy to misread.
- Nothing is saved to disk. Restarting the server ends every game, and `npm run dev` restarts it each time a server file is saved.

## Connected to

- **owns:** [room](room.md)
- **joins:** [reconnect](../../processes/reconnect.md), which is built on these maps
- **looks-like-but-is-not:** `leaveRoom` in the client's store, which is the Leave button and ends up in `explicitLeaveRoom()`

## If you change this

- **Hits:**
  - `playerRoomMap`: `broadcastCountdown()` in socketHandlers.js searches it to find the connection for each player's secret role.
  - Keeping or giving up seats: the `disconnect`, `leave-room`, `remove-player` and `reconnect-player` handlers in socketHandlers.js.
- **Does not hit:** the client, which never sees this class. It only sees the results in [public-state](../wire/public-state.md).
