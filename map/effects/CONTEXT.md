# If you are changing this, open these

Find the closest row, open the cards in it, and read "If you change this" in each. This page only points. The facts are in the cards.

## What players see

| Changing | Open |
|---|---|
| colors, fonts, spacing, buttons, or how a screen fits on a phone | [look](../objects/screens/look.md) |
| the water, the players' drops, the pictures on the cards | [lake](../objects/screens/lake.md), [look](../objects/screens/look.md) |
| animation, or how smoothly things run | [look](../objects/screens/look.md), [lake](../objects/screens/lake.md) |
| how long something stays on screen | [start-game](../processes/start-game.md) for the countdown, [game-board](../objects/screens/game-board.md) for the vote result, [quest-reveal](../objects/screens/quest-reveal.md) for the quest cards |
| how a card turns over | [quest-reveal](../objects/screens/quest-reveal.md), [lake](../objects/screens/lake.md) |
| choosing a team, voting, playing cards, the assassination, game over | [game-board](../objects/screens/game-board.md), [public-state](../objects/wire/public-state.md) |
| the home screen or the lobby | [lobby](../objects/screens/lobby.md), [role](../objects/rules/role.md) |
| the countdown or the role screen | [start-game](../processes/start-game.md), [role](../objects/rules/role.md) |
| which screen shows, the top bar, sheets, messages | [app-shell](../objects/screens/app-shell.md), [phase](../objects/rules/phase.md) |
| the rules that players can read | [room](../objects/rules/room.md) for the numbers, [role](../objects/rules/role.md) for the characters |
| the mini-game | [mini-game](../objects/screens/mini-game.md) |

## How the game works

| Changing | Open |
|---|---|
| a number in the rules: rejections, players, team sizes, fails needed | [room](../objects/rules/room.md) |
| a role: adding one, its name or picture, what it knows | [role](../objects/rules/role.md), [lobby](../objects/screens/lobby.md) |
| the steps of a game or their order | [phase](../objects/rules/phase.md), [quest-round](../processes/quest-round.md), [start-game](../processes/start-game.md) |
| what happens when someone leaves, refreshes or drops out | [reconnect](../processes/reconnect.md), [quest-round](../processes/quest-round.md), [room-manager](../objects/rules/room-manager.md) |
| who may do what, or who is host | [socket-events](../objects/wire/socket-events.md), [reconnect](../processes/reconnect.md) |

## What travels between server and client

| Changing | Open |
|---|---|
| a message | [socket-events](../objects/wire/socket-events.md), [game-context](../objects/wire/game-context.md) |
| what data a screen can use | [public-state](../objects/wire/public-state.md), [game-context](../objects/wire/game-context.md) |

## Running it

| Changing | Open |
|---|---|
| ports, settings, the build, the tests, or how it gets online | [run-and-check](../processes/run-and-check.md) |
