# Card format

The map follows ICM, a way of organizing plain files so that people and coding agents can find what they need, in the "system map" form described by [icm-architect](https://github.com/RinDig/icm-architect). There is one card per part of the game, one per process, and an index of effects.

## Kinds of file

| File | Holds |
|---|---|
| `objects/<cluster>/<name>.md` | one part of the game: what it is and what depends on it |
| `processes/<name>.md` | one thing that happens over time, from input to output |
| `effects/CONTEXT.md` | which cards to open for each kind of change. It only points, so that each fact stays in one card |
| `_index.md` | a list of the cards in a folder, generated from their headers. Edit the cards instead |

## Header

| Field | Meaning |
|---|---|
| `type` | `object` or `process` |
| `title`, `description` | used to build `_index.md` |
| `cluster` | the folder an object card is in: `rules`, `wire` or `screens` |
| `entity` | the main source file, from the root of the repo |
| `consumes`, `produces` | for a process, the object cards it reads and changes |
| `universe` | `live`, `leftover` or `ghost`. [../CONTEXT.md](../CONTEXT.md) explains them |
| `status` | `stub`: started, not to be relied on. `verified`: every claim was checked against the code. `stale`: known to be out of date |
| `verified_at` | the date and commit of that check |

Checked against the code means read. Where a card says "confirmed by running", the behavior was also seen happening in the game or in a script.

## Sections

- **Why this shape**: the reason behind the design, so that a reader can judge a case the card did not foresee.
- **Shape**: the facts, with links to the code.
- **Connected to**: neighboring cards, and things that look related but are not.
- **If you change this**: "Hits" lists what has to change along with it. "Does not hit" names something that sounds affected and is not. Both stop at direct effects, because the next card covers the next step.

## Two differences from ICM's own templates

- **Cards name a file and a function, class or constant, not a line number.** Lines move whenever someone edits a file, and a wrong line number misleads. A name can be searched for, and the link checker reports a file that has moved.
- **There are no "Surfaces" or "See" sections.** Most parts of this app appear in one place, and Shape already links to it.

## Adding or fixing a card

1. Copy [object.md](../_templates/object.md) or [process.md](../_templates/process.md) into the right folder.
2. Read the code behind each claim, then set `status` and `verified_at`. If a comment and the code disagree, go by the code and say so in the card.
3. For a new card, add it to the list in [../AGENTS.md](../AGENTS.md) and to the matching rows in [../effects/CONTEXT.md](../effects/CONTEXT.md).
4. From the root of the repo, rebuild the indexes and check the links:

```
python -I map/_tools/index.py map/objects/rules map/objects/wire map/objects/screens map/processes
python -I map/_tools/links.py .
```

## Where the tools came from

`_tools/links.py` and `_tools/index.py` are unchanged copies from icm-architect at commit `8bc2f56`, used under the MIT license in [_tools/LICENSE](../_tools/LICENSE). The two templates started from the same commit and were adapted as described above.
