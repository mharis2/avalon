---
type: object
title: Game board
cluster: screens
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 0159d29
entity: client/src/components/GameBoard.jsx
description: The screens of a running game, from choosing a team to the winner, and why some of them run behind the server
---

# Game board

The screens of a running game. [GameBoard.jsx](../../../client/src/components/GameBoard.jsx) has no looks of its own. It picks one of seven screens.

## Why this shape

Each step of a round asks for something else, so each step has a screen of its own that shows only what matters now. The players stay in sight from one to the next, because the [lake](lake.md) draws them and not the screens.

## Shape

The first match in this order wins:

| When | Screen |
|---|---|
| `showingResult` is `'vote'` | [VoteResult.jsx](../../../client/src/components/VoteResult.jsx): the votes come up one by one |
| `showingResult` is `'strike'` | [Assassination.jsx](../../../client/src/components/Assassination.jsx): the dagger strikes, and the truth comes out |
| `TEAM_PROPOSAL` | [TeamProposal.jsx](../../../client/src/components/TeamProposal.jsx): the leader draws players together, the others wait |
| `VOTING` | [VotingPhase.jsx](../../../client/src/components/VotingPhase.jsx) |
| `QUEST` | [QuestPhase.jsx](../../../client/src/components/QuestPhase.jsx): two cards for the team, a waiting screen for the others |
| `QUEST_REVEAL` | [QuestReveal.jsx](../../../client/src/components/QuestReveal.jsx). See [quest-reveal](quest-reveal.md) |
| `ASSASSINATION` | [Assassination.jsx](../../../client/src/components/Assassination.jsx), while the Assassin is choosing |
| `GAME_OVER`, and anything unknown | [GameOver.jsx](../../../client/src/components/GameOver.jsx): the winner and everyone's role |

**The first two have to come before the phases.** When they play, the server is already one step ahead: after the last vote it is in the next phase, and after the strike the game is over. Without these checks nobody would see who voted what, or the strike at all.

**VoteResult must not trust the state before the verdict.** After a rejected team, `currentLeader` is already the next leader, `rejectionTrack` has already gone up, and `proposedTeam` is empty. A crown on the wrong head would give the result away before the votes do. So until the verdict, everything comes from the last entry of `voteHistory`.

**How long they take:**

- The vote result stays for four seconds, `VOTE_RESULT_DELAY` in [socketHandlers.js](../../../server/src/socketHandlers.js). The steps at the top of VoteResult.jsx have to fit into it. The verdict comes after 2.05 seconds, which leaves almost two to read it.
- The strike lasts five seconds and plays only on the client. The server has no part in it.

**No phone gives its owner away.** Good and Evil see the same two cards and the same button, because someone may be looking over their shoulder. A Good player who taps Fail is told why that is not possible.

Pieces that several screens share, in `client/src/components/`: `QuestPath` (the five quests), `Rejections` (rejected teams in a row), `Absent` (who is offline while the game waits for them, and the host's way to go on without them), `Bored` (the way to the mini-game) and `TopBar`.

## Connected to

- **owns:** [quest-reveal](quest-reveal.md)
- **owned-by:** [app-shell](app-shell.md)
- **joins:** [lake](lake.md), [public-state](../wire/public-state.md), [game-context](../wire/game-context.md), [quest-round](../../processes/quest-round.md)
- **looks-like-but-is-not:** `client/temp_gameboard.cjs`, an old compiled copy that nothing uses

## If you change this

- **Hits:**
  - The time a vote result stays: `VOTE_RESULT_DELAY`, and the steps in VoteResult.jsx.
  - Something new for players to do: send it with `act()` in [game-context](../wire/game-context.md), so that the screen changes at once, and add it to `useTurn()` for the [mini-game](mini-game.md).
  - Showing the score, the quests or past votes during a big moment: they already know the result. See [public-state](../wire/public-state.md).
  - Texts with numbers in them: the lists in [room](../rules/room.md).
- **Does not hit:** the server, as long as only layout and wording change.
