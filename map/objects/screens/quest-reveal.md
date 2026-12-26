---
type: object
title: Quest reveal
cluster: screens
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 718446b
entity: client/src/components/QuestReveal.jsx
description: The moment the quest cards are turned over, and the timing that server and client share
---

# Quest reveal

The moment after a quest, when its cards are turned over one by one and the result is shown. It is the most exciting part of the game, so nothing may give the result away early.

## Why this shape

Everyone has to see the reveal together, so the server owns the clock. It works out how long the cards take and moves everyone on when that time is up. Clients never report that they have finished. The cost is that the same lengths are written by hand on both sides.

## Shape

The client's half is [QuestReveal.jsx](../../../client/src/components/QuestReveal.jsx). The server's half is `resolveQuestAndBroadcast()` in [socketHandlers.js](../../../server/src/socketHandlers.js).

| Part | Client | Server |
|---|---|---|
| each card but the last | `FACE_DOWN` 1200, then `FACE_UP` 1500 | `2700` |
| the last card | `LAST_FACE_DOWN` 2500, then `FACE_UP` 1500 | `4000` |
| the result | stays until the server moves on | `QR_RESULT_VIEW_MS`, 3500 |

All in milliseconds. In total the server waits `(cards - 1) * 2700 + 4000 + 3500`:

| Cards | 2 | 3 | 4 | 5 |
|---|---|---|---|---|
| Seconds | 10.2 | 12.9 | 15.6 | 18.3 |

If the client takes longer than the server expects, the result is cut short or never seen. If it takes less, the result just stays longer. With two real pages side by side, both turned their cards within 50 ms of the plan.

**What happens inside each step** is up to the client, as long as it is shorter than its step:

- A card falls onto the water and lands after 430 ms. When it turns, the water changes color from that spot, a splash follows after 160 ms, and the card is put away after 1080 ms.
- The last card beats like a heart, faster and faster. `HEARTBEATS` in [useTimeline.js](../../../client/src/game/useTimeline.js) ends at 2400 ms, just before the card turns.
- `useTimeline()` counts every time from the start of the screen, so small delays never add up.

**What keeps the secret:**

- The last card flickers gold and red in turn, in the same way whatever it is.
- The score and the five quests only appear with the result, because the state already includes it. See [public-state](../wire/public-state.md).
- All sheets close, past votes included. See [app-shell](app-shell.md).
- **Fails always come last.** `resolveQuest()` in [Room.js](../../../server/src/Room.js) sorts them, for suspense and so that the order gives nobody away.

After a refresh in the middle, the reveal starts from the first card while the server's clock runs on, so that player misses the end of it.

## Connected to

- **owned-by:** [game-board](game-board.md)
- **joins:** [quest-round](../../processes/quest-round.md), which says what comes next, and [lake](lake.md), which draws the cards and the floods
- **looks-like-but-is-not:** the role screen at the start of a game, [RoleReveal.jsx](../../../client/src/components/RoleReveal.jsx)

## If you change this

- **Hits:**
  - `FACE_DOWN`, `LAST_FACE_DOWN` or `FACE_UP`: the matching number in `resolveQuestAndBroadcast()`, in the same change.
  - `LAST_FACE_DOWN`: `HEARTBEATS` too. The strike in Assassination.jsx uses the same beats.
  - An extra step or pause: add its length to the server's sum.
  - How long the result stays: only `QR_RESULT_VIEW_MS`.
- **Does not hit:**
  - The vote result and the countdown, which have their own timers. See [game-board](game-board.md) and [start-game](../../processes/start-game.md).
  - `server/test_quest_reveal.js`, which waits for the next phase however long it takes.
