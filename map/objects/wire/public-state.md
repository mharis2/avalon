---
type: object
title: Public state
cluster: wire
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 718446b
entity: server/src/Room.js
description: The snapshot of a room that every player receives, and what it gives away early
---

# Public state

The snapshot of a room that every player receives, built by `getPublicState()` in [Room.js](../../../server/src/Room.js). Everyone gets the same one, so it must not hold a secret.

## Why this shape

One full snapshot is simpler than many small changes. A client that missed a message, or has just come back, is up to date after a single one.

## Shape

| Field | Worth knowing |
|---|---|
| `code`, `phase`, `hostId`, `enabledRoles`, `miniGameEnabled` | as their names say |
| `players` | `id`, `name`, `isHost` and `connected`. `missing`: offline, and the game cannot go on without them. During the assassination everyone offline is `missing`, or it would tell who the Assassin is. `gone`: has left, and is only in the list because the quests are decided |
| `gone` | `id` and `name` of those who left earlier in this game, for the list of past votes |
| `currentLeader` | `id` and `name` |
| `currentQuestIndex` | counts from 0. During `QUEST_REVEAL` it is already on the next quest |
| `playerCount` | the number of players that the rules go by. During a quest it can be higher than the number of `players`, because someone may have left since the team was approved |
| `questTeamSizes` | the five team sizes for that number |
| `proposedTeam` | player IDs. Empty again as soon as a team is rejected |
| `voteHistory` | every vote so far, with the leader, the team and who voted what. `calledOff`: the team was approved, but someone left during the quest |
| `calledOffTeams`, `gameNumber` | only there so that a client that was away can tell whether what it did still counts. See `acted` in [game-context](game-context.md) |
| `rejectionTrack`, `maxRejections` | rejected teams in a row, and how many it takes. The client shows both but does not decide anything |
| `questResults` | one entry per finished quest: `passed`, `failCount`, `successCount`, `requiresTwoFails` |
| `currentQuestReveal` | the sorted cards and the result of the last quest. Cleared when the next proposal starts, but not when the game goes on to the assassination or ends |
| `winner`, `winReason` | `null` until the game is decided |
| `currentQuestTeamSize`, `countdownStartTime` | sent, but no component reads them |

Left out on purpose: everyone's roles, the seat tokens, and who has voted, played a card or said that they know their role. For the last three, clients only get counts, in separate events. Only `missing` tells more, and only about someone who is offline.

**The snapshot knows the result before players see it.**

- When `QUEST_REVEAL` starts, `questResults` already includes the quest being revealed, and `winner` is already set if that quest ends the game (confirmed by running). So the [quest reveal](../screens/quest-reveal.md) shows neither the score nor the five quests until its last card is up, and the list of past votes closes before it starts.
- When a vote result arrives, `phase` is already the next one. After a rejection, `currentLeader` is already the next leader and `proposedTeam` is empty. To show the vote, use the last entry of `voteHistory`, as VoteResult.jsx does.

## Connected to

- **owned-by:** [room](../rules/room.md)
- **joins:** [socket-events](socket-events.md), which carry it, and [game-context](game-context.md), which stores it
- **looks-like-but-is-not:** `getFullReveal()`, which holds everyone's roles and is only sent when the game is over

## If you change this

- **Hits:** a new field goes into `getPublicState()`, and needs a starting value in `initialState` in [GameContext.jsx](../../../client/src/context/GameContext.jsx). The store copies in every field it receives, so components can read it from then on.
- **Does not hit:** [socket-events](socket-events.md), which pass the snapshot along whole.
