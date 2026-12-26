---
type: object
title: App shell
cluster: screens
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 718446b
entity: client/src/App.jsx
description: Which screen shows when, the top bar, the sheets and messages that lie on top, and when they close
---

# App shell

`Screen` in [App.jsx](../../../client/src/App.jsx) picks the screen for the current phase. [Shell.jsx](../../../client/src/components/Shell.jsx) holds what can lie on top of any screen.

## Why this shape

The server decides the phase, so the client needs no router. One `switch` on `phase` is all the navigation there is. The URL never changes, so the browser's Back button leaves the game instead of going back a screen.

## Shape

| When | Screen |
|---|---|
| no room yet | [Home.jsx](../../../client/src/pages/Home.jsx) |
| `LOBBY` | [Lobby.jsx](../../../client/src/pages/Lobby.jsx) |
| `COUNTDOWN` | [Countdown.jsx](../../../client/src/components/Countdown.jsx) |
| `ROLE_REVEAL` | [RoleReveal.jsx](../../../client/src/components/RoleReveal.jsx) |
| every later phase | [GameBoard.jsx](../../../client/src/components/GameBoard.jsx), which makes a second choice. See [game-board](game-board.md) |

**Sheets** slide up from the bottom: your role, past votes, the rules, leaving, going on without someone who is offline, and the mini-game. Any component opens one with `useOpen()`. Mostly that is [TopBar.jsx](../../../client/src/components/TopBar.jsx), which every screen draws for itself. A [Sheet](../../../client/src/components/Sheet.jsx) is the browser's own `<dialog>`, so the Escape key and Android's Back close it.

**Every sheet closes by itself when a big moment starts**: the countdown, a vote result, the quest reveal and the strike at Merlin (`bigMoment` in Shell.jsx). Otherwise someone would miss it. It would also spoil it, because the list of past votes already has the result. During such a moment the top bar is hidden or left out, so nothing can be opened either.

**Messages** appear at the top: a lost connection, after a little more than a second, and notices such as an answer from the server, for six seconds. Anything can show one with `tell()` from `useGame()`.

What covers what, from top to bottom:

| Layer | Where |
|---|---|
| a sheet | the browser's top layer, above everything on the page |
| messages | `.messages`, `z-index: 12` |
| splashes | `.splash`, `z-index: 10` |
| the screen | |
| the water | |

So a message cannot be read while a sheet is open. The [mini-game](mini-game.md) stays open the longest, which is why it reports a lost connection itself.

## Connected to

- **owns:** [lobby](lobby.md), [game-board](game-board.md), [mini-game](mini-game.md), [lake](lake.md)
- **joins:** [phase](../rules/phase.md), [game-context](../wire/game-context.md)
- **looks-like-but-is-not:** a router

## If you change this

- **Hits:**
  - A new sheet: a line in Shell.jsx, and something that opens it.
  - A new moment that nobody should miss: add it to `bigMoment`.
  - The order of the three wrappers in App.jsx. Everything reads the store, and screens and sheets take their sizes and text color from `.lake`, so both have to stay outside them.
- **Does not hit:** the countdown and role screens themselves. They are described in [start-game](../../processes/start-game.md).
