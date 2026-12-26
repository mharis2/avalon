---
type: object
title: Role
cluster: rules
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 4c75eee
entity: server/src/gameLogic.js
description: The eight characters, who knows whom, and the host's role switches
---

# Role

A player's secret character. It fixes their team and which other players they know about.

## Why this shape

The server works out what each role knows and sends each player only their own result, in the private `role-reveal` event. That way a client never holds another player's secret until the game is over.

## Shape

| Key | Team | Knows |
|---|---|---|
| `merlin` | Good | every Evil player except Mordred |
| `percival` | Good | which two players are Merlin and Morgana, but not which is which |
| `loyalServant` | Good | nobody |
| `assassin` | Evil | the other Evil players except Oberon |
| `morgana` | Evil | the other Evil players except Oberon. Looks like Merlin to Percival |
| `mordred` | Evil | the other Evil players except Oberon. Hidden from Merlin |
| `oberon` | Evil | nobody, and the other Evil players do not know Oberon |
| `minion` | Evil | the other Evil players except Oberon |

- **Names, keys and teams** are in `ROLES` in [constants.js](../../../server/src/constants.js).
- **What a role knows** is decided by `getRoleInfo()` in [gameLogic.js](../../../server/src/gameLogic.js). The player receives `roleName`, `roleKey`, `team`, `knownPlayers` and a ready-written `description`. The client uses the key, the team and the known players, and has texts of its own.
- **Dealing** is done by `assignRoles()` in the same file. It fills the remaining seats with Loyal Servants and Minions, and refuses to start if more special roles are switched on than a team has seats. In practice only Evil can run out: it has 2 seats with 5 or 6 players, 3 with 7 to 9, and 4 with 10.
- **The host's switches** follow `toggleRole()` in [Room.js](../../../server/src/Room.js). Merlin and the Assassin go on and off together. So do Percival and Morgana, and switching them on also switches on Merlin and the Assassin. Switching off Merlin or the Assassin switches off all four. Mordred and Oberon stand alone.
- **Without Merlin there is no assassination.** Good wins as soon as three quests pass. The same goes for a game whose Assassin has left.

## Connected to

- **owned-by:** [room](room.md), which holds `roleAssignments` and `enabledRoles`
- **joins:** [lobby](../screens/lobby.md), where the host switches roles, and [start-game](../../processes/start-game.md), which deals them
- **looks-like-but-is-not:** `ROLE_DEPENDENCIES` and `SPECIAL_ROLES` in constants.js, which nothing uses

## If you change this

- **Hits:**
  - **What a role is called and does** is told in three places on the client: `ROLES` in [rules.js](../../../client/src/game/rules.js), which names it everywhere and explains it in the rules, `HINTS` in [Lobby.jsx](../../../client/src/pages/Lobby.jsx), and [RoleText.jsx](../../../client/src/components/RoleText.jsx), which tells players what their own role knows.
  - **What a role looks like** is a symbol, not a person, and Percival's should have no religious meaning, so not the Grail. It is a shape in `FIGURES` in [figures.js](../../../client/src/lake/figures.js), its colors in `TINTS` in [paint.js](../../../client/src/lake/paint.js) and, for an Evil one, its key in `EVIL_CARDS` there. [lake](../screens/lake.md) says where it has to be readable.
  - **A new optional role** needs `ROLES`, `assignRoles()`, `getRoleInfo()`, and `enabledRoles` and `toggleRole()` in Room.js, as well as all of those, and `OPTIONAL_ROLES` in rules.js.
  - **The keys `assassin` and `merlin`** are compared by name in `assassinate()` and `assassinIsHere()` in Room.js, and `assassin` also in [Assassination.jsx](../../../client/src/components/Assassination.jsx) and [useTurn.js](../../../client/src/game/useTurn.js).
- **Does not hit:** [game-context](../wire/game-context.md), which stores the role as it arrives.
