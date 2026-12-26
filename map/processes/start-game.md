---
type: process
title: Start a game
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 718446b
consumes: [../objects/rules/room.md, ../objects/rules/role.md]
produces: [../objects/rules/phase.md]
description: From the host pressing Start, through the countdown and role screen, to the first team proposal
---

# Start a game

The host presses Start game in the lobby, or Play again on the game over screen. Roles are dealt, and each player sees their own.

**Input:** a room with 5 to 10 players
**Movement:** deal the roles, count down, show each player their role, wait for everyone
**Output:** phase `TEAM_PROPOSAL`, with a random first leader

## Why this shape

The server times the countdown, as it does every timed step, so that all players get their roles at the same moment. It then waits until each player says that they know their role, so nobody misses it because the game moved on.

## Steps

1. The host's client sends `start-game`. `startGame()` in [Room.js](../../server/src/Room.js) deals the roles, picks the first leader and sets the phase to `COUNTDOWN`. It refuses if there are too few players or too many special roles.
2. Everyone gets `game-countdown`. [Countdown.jsx](../../client/src/components/Countdown.jsx) shows 3, 2 and 1 for a second each, then Go until the server moves on.
3. After 4.5 seconds the server sets `ROLE_REVEAL` and sends each player their own `role-reveal`.
4. [RoleReveal.jsx](../../client/src/components/RoleReveal.jsx) shows a dark mirror. A tap turns it over to show the role, and another hides it again. "I know my role" sends `player-ready`. It only works once the role has been seen.
5. When as many players have pressed it as there are in the room, the phase becomes `TEAM_PROPOSAL`.

**The length of the countdown is written in two places:** `COUNTDOWN_MS` in [socketHandlers.js](../../server/src/socketHandlers.js), and `STEPS` in Countdown.jsx, with a second each. The 1.5 seconds left over are how long Go stays.

**Play again** sends `restart-game`. `dealAgain()` resets the room and runs the same steps without going through the lobby. That can be impossible, because players have left and there are now too few, or too many Evil roles for the seats. Then everyone goes back to the lobby, and the host sees why.

**Anyone who is not ready holds up everyone**, offline players included. The screen shows how many are ready and who is offline, and the host can go on without them.

**If someone leaves before the first team is chosen**, the roles are dealt again, because the sides would no longer be even. A `player-ready` that was sent just before that is ignored, or it would count for a role that its sender has not seen.

## If you change this

- **Hits:**
  - The length of the countdown: both places above.
  - What happens when a game starts: `broadcastCountdown()`. `start-game`, `restart-game` and dealing again after someone left all go through it.
- **Does not hit:** `countdownStartTime`. The server sends it, but Countdown.jsx ignores it and always starts at 3, even after a refresh halfway through.
