---
type: object
title: Mini-game
cluster: screens
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 718446b
entity: client/src/components/skullDodge.js
description: Skull Dodge, also called Brainrot, which players can open while they wait
---

# Mini-game

Skull Dodge, a small game in the style of Flappy Bird. Players open it with "Bored? Play Brainrot" or the controller icon while they wait. The real game goes on underneath.

## Why this shape

The game itself is a plain class that knows nothing about React or Avalon. It lives outside the component, so whatever other players do cannot restart it, and closing it only pauses it. The server only knows whether it is allowed, because the host can switch it off for everyone.

## Shape

| File | What it does |
|---|---|
| [skullDodge.js](../../../client/src/components/skullDodge.js) | the game: movement, crashes, score and drawing |
| [MiniGame.jsx](../../../client/src/components/MiniGame.jsx) | the sheet around it, the words, taps and keys, and the host's switch |
| [useTurn.js](../../../client/src/game/useTurn.js) | what Avalon is waiting for you to do, or `null` |

- **It plays the same on every screen.** Speeds are per second, and the world moves in steps of 1/120 of a second. A script got the same score at 30, 60, 90, 120 and 240 frames a second.
- **Avalon comes first.** The game closes at every big moment, like all sheets (see [app-shell](app-shell.md)). It pauses when it is your turn, and a button takes you back. It also pauses when the tab is hidden.
- **A tap right after a crash or a pause does nothing** for 0.6 seconds, and a pause lasts for as long as someone keeps tapping. Otherwise a player in full swing would tap the message away before reading it.
- The run and the best score are kept until the page is reloaded.
- **The host's switch** is inside the sheet. When it is off, the ways in disappear for everyone else, and an open game closes with a message. The host keeps the icon, because it is the only way to switch it on again.
- The [lake](lake.md) rests while the game is open.
- The skull is an emoji. Drawing one on every frame took more time than everything else together, so it is drawn once and then copied.

## Connected to

- **owned-by:** [app-shell](app-shell.md)
- **joins:** [game-context](../wire/game-context.md), for the switch and for whose turn it is
- **looks-like-but-is-not:** part of the real game. It has no effect on phases, timers or rules

## If you change this

- **Hits:**
  - A new thing that players have to do in Avalon: `useTurn()`, or the mini-game won't tell them.
  - The switch: `toggle-minigame` and `minigame-toggled` in [socket-events](../wire/socket-events.md), and the effect in Shell.jsx that closes the game.
  - The colors: skullDodge.js for the drawing, and MiniGame.css for the words on top.
- **Does not hit:** anything on the server beyond that switch.
