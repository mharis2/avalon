---
type: object
title: Lobby and home
cluster: screens
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 718446b
entity: client/src/pages/Lobby.jsx
description: The home screen, the lobby, the room code and the role picker
---

# Lobby and home

On the home screen a player creates or joins a room. In the lobby they gather, see the room code and, if they are the host, choose roles and start the game.

## Why this shape

Both screens only send events and wait. Nothing changes until the server answers. That is why two roles can switch together after one tap: the lobby shows the server's answer, not the tap.

## Shape

**[Home.jsx](../../../client/src/pages/Home.jsx)** shows the castle, two buttons, and then a form. Errors appear in the form. The server may still have to wake up, so it gets a minute to answer. After a refresh, the page says "Finding your seat again" until it knows whether the seat is still there.

**[Lobby.jsx](../../../client/src/pages/Lobby.jsx)**:

- The players sit in a ring, and the middle counts them.
- The six optional roles come from `OPTIONAL_ROLES` in [rules.js](../../../client/src/game/rules.js). A tap shows one sentence about the role, from `HINTS`, for six seconds. For the host it also switches the role. Which roles depend on each other is decided by `toggleRole()` on the server, described in [role](../rules/role.md).
- The start button stays off while there are too few players, or more Evil roles than Evil seats. It says which, and the line above it says how many to switch off. The server checks the same again.
- A tap on the room code copies it. Browsers only offer the clipboard on `https` and on localhost, so there is an older way for a game on the home network.

## Connected to

- **owned-by:** [app-shell](app-shell.md)
- **joins:** [role](../rules/role.md), [start-game](../../processes/start-game.md), and [lake](lake.md), which draws the castle and the ring
- **looks-like-but-is-not:** a separate thing on the server. There, a lobby is a [room](../rules/room.md) whose phase is `LOBBY`

## If you change this

- **Hits:**
  - What a role does: `HINTS` here, and the other texts listed in [role](../rules/role.md).
  - How many Evil seats there are: the server's table decides, and `SIDES` in rules.js is a copy. Both are listed in [room](../rules/room.md).
- **Does not hit:** who may switch roles or start. The server checks that itself, so moving or hiding a button does not change the rule.
