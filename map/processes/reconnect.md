---
type: process
title: Leave and reconnect
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 718446b
consumes: [../objects/rules/room-manager.md, ../objects/wire/game-context.md]
produces: [../objects/wire/public-state.md]
description: What happens on a refresh, a dropped connection or Leave, and who keeps which seat
---

# Leave and reconnect

What happens when a player refreshes the page, loses their connection or presses Leave.

**Input:** a player in a room whose connection ends
**Movement:** keep the seat for a while, let the same browser tab claim it again, otherwise give it up
**Output:** the same seat back, or one player fewer

## Why this shape

Phones lock and pages reload, so a lost connection does not mean that someone left. The server keeps the seat for a time, and the browser tab remembers which seat was its own.

Everyone in the room can see every `playerId`, so an ID cannot prove who is coming back. Each seat has a secret token for that, which only the server and that player's browser tab know.

## Steps

1. When someone creates or joins a room, the answer carries a `token` for their seat. `saveSession()` in [GameContext.jsx](../../client/src/context/GameContext.jsx) keeps it with `roomCode` and `playerId` in `sessionStorage`.
2. When the connection ends, the `disconnect` handler in [socketHandlers.js](../../server/src/socketHandlers.js) marks the player as not connected and tells the others. If they were the host, the next connected player becomes host. With nobody else connected, they stay host. A timer starts: 5 minutes if the room was in the lobby, 10 minutes if a game was running.
3. The page keeps trying to connect for as long as it is open, with five seconds between two tries at most, and says that the connection is lost. On every new connection it sends `reconnect-player` with the saved values. If the token does not fit the seat, the server refuses, and the client goes back to the home screen and says why. Otherwise the server stops the timer and answers with the public state and the player's role. During `LOBBY` and `COUNTDOWN` it leaves the role out, because the roles are not out yet. When the game is over it adds everyone's role.
4. If the timer runs out first, the seat is given up. Until then the others see who is offline when the game is waiting for them, and the host can go on without them, which gives the seat up at once (`remove-player`).

Pressing Leave skips the waiting: the seat is given up at once, and the saved values are deleted.

What a lost seat means for a game that is running is in [quest-round](quest-round.md). If the host is the one who goes, the next player who is connected becomes host.

### What a refresh keeps and loses

Kept (confirmed by running):

- the seat, the role, and everything in the [public state](../objects/wire/public-state.md)
- a vote or quest card that was already played. It still counts

Lost:

- **Being host**, if anyone else was connected. It does not come back (confirmed by running).
- The page's own memory of having voted or played. The buttons are back, and using them again replaces the first choice for as long as the round is open (confirmed by running). A leader has no vote buttons, before or after.
- The team a leader was still picking.
- The counts of votes and cards so far. They are left out until the next one arrives.

The seat belongs to one browser tab. A refresh keeps it. Closing the tab, or opening the game in a new one, does not, and `join-room` refuses anyone while a game is running.

## If you change this

- **Hits:**
  - What is saved in the browser: `saveSession()`, `readSession()` and `forgetSession()` in GameContext.jsx, and step 3.
  - The token: `issueSeatToken()`, `ownsSeat()` and `playerLeaves()` in [Room.js](../../server/src/Room.js). It must never be part of a player object or the public state, because those go to everyone. `server/test_seats_and_timers.js` checks that.
  - The time limits: the `disconnect` handler, and the separate 10-minute limit for empty rooms in `leaveRoom()` in [RoomManager.js](../../server/src/RoomManager.js).
  - Who the game is waiting for: `isMissing()` in Room.js. It must not tell who the Assassin is.
- **Does not hit:** [socket.js](../../client/src/socket.js). It decides how the page looks for a connection, not how long the seat is kept.
