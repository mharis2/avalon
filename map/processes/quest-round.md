---
type: process
title: Quest round
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 718446b
consumes: [../objects/rules/room.md, ../objects/rules/role.md]
produces: [../objects/rules/phase.md, ../objects/wire/public-state.md]
description: Propose, vote, play, reveal, what ends the game, and what happens when someone leaves mid-round
---

# Quest round

One trip around the game: a leader proposes a team, everyone votes, the team plays its cards, and the result is shown. It repeats until one side wins.

**Input:** phase `TEAM_PROPOSAL`
**Movement:** propose, vote, show the vote, play, reveal
**Output:** the next `TEAM_PROPOSAL`, or `ASSASSINATION`, or `GAME_OVER`

## Why this shape

Players move the game on when they have something to decide. A server timer moves it on when they only have something to watch, so nobody has to press a button in the middle of a round.

## Steps

The rules are methods of `Room` in [Room.js](../../server/src/Room.js). The events and timers are in [socketHandlers.js](../../server/src/socketHandlers.js).

1. **Propose.** `proposeTeam()` checks the size of the team and that the sender is the leader. The handler then casts the leader's own vote as Approve, so the leader never gets to vote.
2. **Vote.** Everyone sees how many have voted, not who. When the last vote arrives, `resolveVotes()` counts. More than half of the players must approve, and a tie rejects.
3. **Show the vote** for four seconds. See [game-board](../objects/screens/game-board.md) for how the timing is shared.
   - Approved: the rejection count goes back to 0 and the team plays.
   - Rejected: the count goes up, the next player leads, and it is back to step 1. Too many rejections in a row win the game for Evil. The limit is in [room](../objects/rules/room.md).
4. **Play.** Each team member plays Success or Fail. `submitQuestAction()` refuses Fail from a Good player.
5. **Reveal.** `resolveQuest()` decides the result and what comes after it. When the reveal has been shown, a timer calls `finishQuestReveal()`, which moves on. See [quest-reveal](../objects/screens/quest-reveal.md) for the steps and the timing.
6. **What next:**
   - Three failed quests: Evil wins.
   - Three passed quests: the Assassin names one player. If it is Merlin, Evil wins, otherwise Good does. In a game without Merlin, or when the Assassin has left, Good wins at once.
   - Otherwise the next player leads, and it is back to step 1.

### When someone leaves in the middle

Someone is gone for good when they press Leave, when they have been offline for too long, or when the host goes on without them. Nobody should have to wait for them then, and leaving must not help either side. `playerLeaves()` in Room.js decides what it means, and `broadcastLeaving()` in socketHandlers.js tells the others.

| Phase | What happens |
|---|---|
| `COUNTDOWN`, `ROLE_REVEAL` | nobody has played yet, so the roles are dealt again for the rest |
| `TEAM_PROPOSAL` | if they were the leader, the next player leads. If not, the leader goes on choosing |
| `VOTING` | the team is called off. That is not a rejection, and the next player leads |
| `QUEST` | the same, if their card is missing. If they have played it, or were not on the team, the quest goes on |
| `QUEST_REVEAL` | the cards are shown to the end |
| `ASSASSINATION` | the Assassin can still strike them. If they were the Assassin, Good wins |
| `GAME_OVER` | nothing. The others keep looking at the result |

With fewer than five players left, everyone goes back to the lobby instead. That does not apply once the quests are decided.

- **Merlin cannot get away by leaving.** `room.gone` keeps everyone who has left, and `seatTheGone()` puts them back into the list when the quests are decided. So they can be struck, and their role is shown at the end.
- **The crown is a place in the list**, not a player. `takeFromList()` keeps it with the same person when someone before them goes. When the leader goes, the next player slides into that place, and `crownMoved` keeps `advanceLeader()` from skipping them.
- **Team sizes and the two-fail rule** become those for the smaller group with the next team. A quest that is under way keeps the ones from when its team was approved. Both go by `getPlayerCount()`.

`server/testLogic.js` checks each row, and plays thousands of random games in which players leave at any moment.

### Timers belong to one game

A room can go back to the lobby while a timer is waiting, because the host ended the game or too few players are left. The timer must then do nothing, or it would push the lobby into a game that is over. So every timed step goes through `laterInThisGame()` in socketHandlers.js. It remembers `room.gameNumber`, which `resetForNewGame()` raises, and drops the step if the number has changed (confirmed by running).

## If you change this

- **Hits:**
  - The order of the steps: [phase](../objects/rules/phase.md), and the order of checks in [game-board](../objects/screens/game-board.md).
  - Any number in the rules: the lists in [room](../objects/rules/room.md).
  - A new timed step: use `laterInThisGame()`, not `setTimeout`.
  - What happens when someone leaves: `playerLeaves()` in Room.js, the messages in `aboutLeaving()` in [words.js](../../client/src/game/words.js), and what [LeaveSheet.jsx](../../client/src/components/LeaveSheet.jsx) and [AbsentSheet.jsx](../../client/src/components/AbsentSheet.jsx) say before it happens.
  - A new step that waits for players: a case in `isMissing()` and in `playerLeaves()`, or it can get stuck again.
- **Does not hit:** [socket-events](../objects/wire/socket-events.md). The server decides the order, and the events stay the same.
