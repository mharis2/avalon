---
type: object
title: Socket events
cluster: wire
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 718446b
entity: server/src/socketHandlers.js
description: Every message between client and server, who may send it and what it carries
---

# Socket events

The named messages between client and server. They are the only link between the two halves of the app.

## Why this shape

Most messages from the server carry the whole [public state](public-state.md) instead of just the change, so a client that missed one is put right by the next. The few that carry only a number are counts, sent often while everyone waits.

## Shape

### From client to server

Handled in `setupSocketHandlers()` in [socketHandlers.js](../../../server/src/socketHandlers.js). Each one answers with `{ success: true }` or `{ error: "a sentence for the player" }`. `create-room`, `join-room` and `reconnect-player` also answer with the public state. The first two add the secret `token` for the new seat. The last one adds your own role, and everyone's once the game is over.

| Event | Carries | Who may send it |
|---|---|---|
| `create-room` | `playerName` | anyone |
| `join-room` | `roomCode`, `playerName` | anyone, while the room is in `LOBBY` |
| `toggle-role` | `roleKey` | host |
| `start-game` | | host |
| `player-ready` | | any player |
| `propose-team` | `team`, a list of player IDs | the leader. It also casts the leader's Approve |
| `submit-vote` | `vote`: `approve` or `reject` | any player |
| `submit-quest-action` | `action`: `success` or `fail` | team members. The server refuses `fail` from a Good player |
| `assassinate` | `targetId` | the Assassin |
| `end-game`, `return-to-lobby` | | host. The two do exactly the same thing |
| `restart-game` | | host |
| `toggle-minigame` | | host |
| `leave-room` | | any player |
| `remove-player` | `playerId` | host, and only for someone who is offline |
| `reconnect-player` | `roomCode`, `playerId`, `token` | whoever has the seat's token. See [reconnect](../../processes/reconnect.md) |

### From server to client

Handled in `GameProvider` in [GameContext.jsx](../../../client/src/context/GameContext.jsx).

| Event | Carries, besides the public state | When |
|---|---|---|
| `player-joined` | | someone joined or came back. Not sent to that person |
| `player-left` | `name` and `outcome`, if they are gone for good | someone left or lost their connection. `outcome` says what it means for the game, see `playerLeaves()` in Room.js |
| `roles-updated` | | the host switched a role |
| `game-countdown` | `countdownStartTime` | a game starts or restarts |
| `role-reveal` | `roleInfo` | the countdown is over. Sent to one player at a time, each with their own role |
| `player-ready-update` | `readyCount`, and no state | someone said that they know their role |
| `phase-change` | | the phase changed |
| `team-proposed` | | voting begins |
| `vote-submitted` | `votedCount`, and no state | someone voted |
| `vote-result` | `votes`, `approved` and the counts | the last vote arrived. The state in it is already the next phase |
| `quest-action-submitted` | `submittedCount`, and no state | someone played a card |
| `assassination-result` | the target, the winner and everyone's roles | the Assassin chose |
| `game-over` | everyone's roles | the game ended. After an assassination it follows `assassination-result` at once. Also sent instead of `player-left` when the Assassin leaves before the strike |
| `returned-to-lobby` | `name`, if someone left and that is why | the game was ended, or cannot go on or start again with the players who are left |
| `minigame-toggled` | `miniGameEnabled`, and no state | the host switched the mini-game |

## Connected to

- **joins:** [public-state](public-state.md), [game-context](game-context.md)
- **looks-like-but-is-not:** `advance-phase`, which the server listens for and no client sends

## If you change this

- **Hits:**
  - An event from the server needs a line in `handlers` in `GameProvider`, which adds and removes them all.
  - An event from the client needs an action in `GameProvider`, because components do not touch the socket.
  - `server/test_quest_reveal.js` uses many of these names.
- **Does not hit:** the rules in [room](../rules/room.md). Hiding a button is not a rule, though: the server has to check who is asking, because anyone can send any event.
