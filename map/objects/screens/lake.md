---
type: object
title: Lake
cluster: screens
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 0159d29
entity: client/src/lake/engine.js
description: Everything that is drawn on every frame, which is the water, the players as drops, the cards and the splashes
---

# Lake

Everything liquid in the game: the water, its rings and floods of color, the players' drops, the moving water in the cards, and the splashes. It is all in `client/src/lake/`.

## Why this shape

The lake goes on living while React swaps one screen for the next. That is why players glide from the lobby into the countdown and on to the game, instead of vanishing and coming back. So it is one object outside React, with one loop that draws each frame. Screens only tell it what has changed.

## Shape

| File | What it does |
|---|---|
| [engine.js](../../../client/src/lake/engine.js) | `lake`, the one object that screens talk to, and the loop |
| [water.js](../../../client/src/lake/water.js) | the shader that draws the water and the drops, and `MOODS` |
| [seating.js](../../../client/src/lake/seating.js) | where the players sit. Only numbers, nothing is drawn |
| [Players.jsx](../../../client/src/lake/Players.jsx) | the ring of players as buttons with names, and their colors |
| [Card.jsx](../../../client/src/lake/Card.jsx), [reflection.js](../../../client/src/lake/reflection.js), [paint.js](../../../client/src/lake/paint.js) | a card: the element, its moving water, and its still picture, which is drawn once and kept |
| [figures.js](../../../client/src/lake/figures.js), [Figure.jsx](../../../client/src/lake/Figure.jsx) | the symbols of the eight characters, the Assassin's dagger and the swords, as shapes |
| [splash.js](../../../client/src/lake/splash.js), [needle.js](../../../client/src/lake/needle.js), [island.js](../../../client/src/lake/island.js) | drops in the air, how the Assassin's dagger turns, and the castle on the home screen |
| [Lake.jsx](../../../client/src/lake/Lake.jsx), [useMood.js](../../../client/src/lake/useMood.js), [shared.js](../../../client/src/lake/shared.js) | the two canvases around all screens, the color a screen starts with, and small helpers |

What a screen can do:

- `useMood('night')` gives the water its color when the screen opens.
- `lake.flood('gold', spot)` lets a new color spread from a spot, `lake.ring(spot, strength)` sends out a ring, and `lake.burst(spot, …)` throws drops into the air. A spot is an element, a player's ID, or `{ x, y }`.
- `<Players>` fills the free space of a screen with the ring. You sit at the bottom, and the turn order runs clockwise. Its comment explains the options.
- `lake.rest(true)` stops the drawing while something else covers the screen.

Things to know before changing it:

- **What you see is not what you tap.** The shader paints a drop, and a transparent button lies on top of it. The engine places both from the same numbers.
- **A team is drops that have run together.** Each drop adds to one sum, and there is water wherever that sum passes about 1. `standApart()` in seating.js uses the same sum to keep everyone else clear, because a player who looks joined would look like part of the team.
- **Seats shrink until everything fits.** `seating()` tries sizes from large to small, and takes the first one where nobody touches and every name has room. What stands in the middle of the ring counts too, like a number or the sword on the winner screen: the screen gives its largest size as `center`, names stop before it, and on a small phone it shrinks to the height that is left, `--tall`.
- **Colors belong to a place in the list, not to a person.** When someone leaves, everyone who came after them gets another color.
- **Without WebGL** the page shows plain colors and round drops (class `still`), and everything still works. If a phone takes WebGL away for a while, the water comes back by itself.

## Connected to

- **owned-by:** [app-shell](app-shell.md), which puts it around all screens
- **joins:** [look](look.md) for colors and sizes, and every screen
- **looks-like-but-is-not:** `Lake` in Lake.jsx is the React component. `lake`, with a small l, is the engine that everyone calls

## If you change this

- **Hits:**
  - The sum in the shader: `standApart()` in seating.js, in the same change.
  - The markup of a drop: the engine moves the outer `div` and writes `--r`, `--room` and `--touch` on its first child.
  - A larger number or a longer word in the middle of the ring: `center` in [Lobby.jsx](../../../client/src/pages/Lobby.jsx), [Countdown.jsx](../../../client/src/components/Countdown.jsx) or [GameOver.jsx](../../../client/src/components/GameOver.jsx). The seats keep clear of the size given there, not of what is really shown.
  - More than ten players: `COLORS` in Players.jsx has ten, and `MAX_DROPS` in water.js is ten and one for the team.
  - Something new that moves: give it `draw(seconds, dt)` and `busy`, and hand it to `lake.add()`, which returns the function that removes it.
  - Something that gets its place from `onArrange`, like the dagger: put it before `<Players>`, or it does not exist yet when the places arrive.
  - The symbol of a character: it is seen standing on the water of a card and on a round badge, which cuts off the corners. Look at it on both, and at the smallest badges, on the winner screen with ten players. The dagger at the assassination is the one from the Assassin's card without the blood, `DAGGER`.
- **Does not hit:** the server, or the pace of the game.
