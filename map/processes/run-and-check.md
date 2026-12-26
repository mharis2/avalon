---
type: process
title: Run and check
universe: live
status: verified
verified_at: 2026-12-26, on top of commit 718446b
consumes: [../objects/wire/socket-events.md]
produces: []
description: Running the game on your own computer, putting it online, and which tests work
---

# Run and check

How to run the game on your own computer, build it and test it.

**Input:** Node (checked with version 20), and `npm install` done in both `server/` and `client/`
**Movement:** start the server, start the client, open one tab per player, run the test
**Output:** a running game, a build in `client/dist`, and a test log

## Why this shape

Server and client are two separate packages with nothing above them, so each is installed, started and built in its own folder. There is no `npm test`. The tests are plain scripts, and all of them test the server. Nothing tests the client, so after a change there, build it and play a round.

## Steps

1. **Server:** `npm run dev` in `server/`. It listens on port 3001, and http://localhost:3001/health should answer with `"status":"ok"`. It restarts whenever a server file is saved, which ends every game.
2. **Client:** `npm run dev` in `client/`, then open http://localhost:5173.
3. **Several players on one computer:** open a new tab for each player. Every tab has its own session, so five tabs make five players. Duplicating a tab copies its session, and the copy then takes over the same player.
4. **Build:** `npm run build` in `client/` writes to `client/dist`, which git ignores.

The server reads `PORT` and `CORS_ORIGIN`. The client reads `VITE_SERVER_URL`, but only when it is built or when the dev server starts.

## Where it is live

| Part | Where | How to put a new version online |
|---|---|---|
| page | https://avalon-with-friends.vercel.app, the project `avalon-with-friends` on Vercel | `vercel deploy --prod` in `client/`. Vercel is not connected to GitHub, so a push does not change the page. The first time, `vercel link` ties the folder to the project |
| server | https://avalon-9j3i.onrender.com, on Render | push to `main` on GitHub. The dashboard of Render shows which commit is live. If yours is not there after ten minutes, press Manual Deploy there: on 2026-12-26 a push alone did not change the server |

- **Put both online together, the page first.** The new page gets on with the old server. An old page cannot come back into a game on a new server if the way of rejoining has changed.
- **A new version of the server ends every game that is running**, because games are only kept in memory.
- **The page learns the server's address when it is built**, from `VITE_SERVER_URL` in the project's settings on Vercel.
- **The server sleeps when nobody uses it.** The first visitor then waits until it is awake. `enter()` in [GameContext.jsx](../../client/src/context/GameContext.jsx) gives it a minute.

## Tests

| Script | Today | What it covers |
|---|---|---|
| [test_quest_reveal.js](../../server/test_quest_reveal.js) | works | five players through a running server, from creating a room to the proposal after the first quest |
| [testLogic.js](../../server/testLogic.js) | works | the rules alone: whole games with 5 to 10 players, and what happens when someone leaves in each phase. For each size it plays 1,000 random games, and 1,000 more in which players leave at any moment. About 3 seconds |
| [test_seats_and_timers.js](../../server/test_seats_and_timers.js) | works | nobody can take another player's seat or read their role, a game that was ended stays ended, and everyone hears what it means when someone leaves. About 20 seconds |

The last two need nothing running. Start them with `node server/testLogic.js` and `node server/test_seats_and_timers.js`. Both end with an error code if something fails.

To run `test_quest_reveal.js`:

1. Start the server. The test uses port 3001, and waits forever if nothing answers there.
2. Go to a folder outside the repo. The script writes `test.log` into the folder you are in, and `server/test.log` is tracked by git.
3. Run `node <path to the repo>/server/test_quest_reveal.js`. It takes about 20 seconds and prints nothing.
4. Read `test.log`, which the script empties each time it starts. The test passed if the last line is `TEST COMPLETED SUCCESSFULLY.` Three lines that say `Action error:` are normal. They come from the three players who are not on the quest team.
5. If the script is still running after a minute, it has failed. It has no time limit, so it waits forever for the step that did not happen. Stop it, and see in `test.log` how far it got.

## If you change this

- **Hits:** the port. 3001 is written in [index.js](../../server/src/index.js), in [socket.js](../../client/src/socket.js) and in `test_quest_reveal.js`.
- **Does not hit:** `server/testQuestReveal.js`, which has nearly the same name but is out of date. [../CONTEXT.md](../CONTEXT.md) lists the other scripts that no longer work.
