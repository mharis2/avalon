---
type: object
title: Look
cluster: screens
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 0159d29
entity: client/src/index.css
description: The Living lake style, with its colors, type, shared classes, screen sizes, and what keeps it smooth
---

# Look

The style that all screens share. The whole game takes place on the surface of a lake. Players are drops of water, cards are mirrors in it, and the color of the water carries the mood.

## Why this shape

One picture runs through everything, so motion can mean something: a ring answers a tap or an arrival, and a flood of color brings news. React draws the words and the buttons. Everything liquid is drawn by the [lake](lake.md), so it can move on every frame without React.

## Shape

### Colors

The color of the water tells which part of the game this is. The colors are in `MOODS` in [water.js](../../../client/src/lake/water.js).

| Mood | Colors | Used for |
|---|---|---|
| `dawn` | peach over teal | home, lobby, countdown |
| `day` | mint and teal | choosing a team and voting on it |
| `night` | deep blue | everything secret: the role screen, playing cards, votes being opened, a card face down |
| `gold` | yellow and orange | a team approved, a Success, Good wins |
| `blood` | red | a team rejected, a Fail, Evil wins |
| `dusk` | orange and purple | the assassination |

- **Text turns light or dark by itself.** A mood with `pale: true` gives `.lake` the class `pale`, which switches `--ink` from dark to light. The engine does that once a flood has spread for about a third of the screen's height, not at the moment it starts.
- The few other colors are in `:root` in [index.css](../../../client/src/index.css). A color that is drawn on a canvas is written again in JavaScript, because a canvas cannot read CSS variables: the votes in VoteResult.jsx, the splashes in QuestReveal.jsx, and blue for Good and dark red for Evil in Assassination.jsx and GameOver.jsx.
- **The badge of a character** is pale yellow for Good and coral for Evil on every screen, close to the sun on their cards, so that one set of symbol colors works on both. It is `.figure` in index.css.

### Type

Milonga for headings and buttons (`--heading`), Averia Sans Libre for the rest. Both load from Google Fonts in [index.html](../../../client/index.html).

### Shared classes

From top to bottom, a screen (`.scene`) usually has the top bar, `.ask` with a heading and one sentence, `.pool` for the players in all the space that is left, and `.end` with the buttons. Buttons are `.btn`, with `.quiet`, `.red` and `.small` as variants. `.pop` makes something jump up when it appears.

Each screen has a stylesheet with the same name next to it. [main.jsx](../../../client/src/main.jsx) imports `index.css` first, so a screen's rule wins over a shared rule of the same weight. Shared rules that start with `.lake`, such as `.lake .btn.quiet`, weigh more. To beat one of those, start with `.lake` as well.

### Screen sizes

`.lake` is a container, so sizes follow the space the game has and not the window. All size rules are `@container` rules, with `cqh` and `cqw` instead of `vh` and `vw`.

| Step | For |
|---|---|
| up to 690 px high | small phones, and phones with a tall browser bar |
| up to 560 px high | the smallest ones |
| up to 480 px high and at least 540 px wide | phones on their side. The picture is on the left, words and buttons are on the right |

The last step is in `index.css` for most screens. Countdown, RoleReveal, QuestReveal, QuestPhase, Home and MiniGame add their own part to it. A screen never scrolls. Only sheets do.

### Less motion

If a device asks for less motion, there are no rings and no splashes, players don't drift, and the water changes color at once. The pace of the game stays the same, and the last quest card still glows. `calm` in [shared.js](../../../client/src/lake/shared.js) does this for everything the lake moves, and a rule at the end of `index.css` does it for CSS.

### What keeps it smooth

Measured in a browser slowed down to a quarter of a laptop's speed, the page is busy for about a third of the time while players wait, and for about two thirds while votes are opened or cards turn over. These made the difference:

- **The engine moves a plain `div` around each drop**, never the styled button inside, and only when the drop has reached the next dot of the screen. That halved the work while players wait.
- **The text color on `.lake` has no transition.** Every element inherits it, so a transition makes the browser work through the whole page on every frame.
- **`seat()` only measures the page when somebody has moved.** Most updates change a word or a color.
- **The water gets softer by itself** on a device that cannot keep up. See `adapt()` in water.js.

## Connected to

- **joins:** [lake](lake.md), which draws the water, the drops and the cards, and [app-shell](app-shell.md) for what covers what
- **looks-like-but-is-not:** the neon colors of the [mini-game](mini-game.md), which are its own

## If you change this

- **Hits:**
  - The colors of a mood: every screen with that mood. Check that the text can still be read, and set `pale` to match. The first color of `dawn` is also `theme-color` in index.html.
  - The font or size of names: `NAME_ROW` and `NAME_HALF` in [seating.js](../../../client/src/lake/seating.js), which keep names in a team from covering each other.
  - The layout of a screen: look at it on a phone on its side, too.
- **Does not hit:** the pace of the game. The server does not know how long an animation runs. [quest-reveal](quest-reveal.md) lists the lengths that do matter.
