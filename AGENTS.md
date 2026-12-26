# Avalon

An online version of the board game The Resistance: Avalon, for 5 to 10 players. Each player is secretly Good or Evil, and the two sides fight over five quests.

The server holds the rules and all game state, in memory only. The client is a React app that shows that state. The two talk only through Socket.IO events.

## Where things live

| Folder | What it holds |
|---|---|
| `server/src/` | the rules, the rooms and the socket events (Node, Express, Socket.IO) |
| `client/src/` | what players see (React, Vite, plain CSS) |
| `map/` | a short card on each part: what it is, why it is built that way, and what else breaks when it changes |

## Where to go

| If you are | Open |
|---|---|
| changing anything in the game | [map/effects/CONTEXT.md](map/effects/CONTEXT.md), then the cards it names |
| trying to understand one part | [map/AGENTS.md](map/AGENTS.md), then one card |
| running it, testing it or putting it online | [map/processes/run-and-check.md](map/processes/run-and-check.md) |
| new to the map, or unsure whether a file is still used | [map/CONTEXT.md](map/CONTEXT.md) |
| adding or fixing a card | [map/_meta/schema.md](map/_meta/schema.md) |

## Keeping the map true

The code is the source of truth, and the map points at it. When a change makes a card wrong, fix the card in the same change, because the next reader will trust it. This checks that every link in the map still leads somewhere (run it from this folder):

```
python -I map/_tools/links.py .
```
