# Map of Avalon

One card per part of the game. Find the part here, open its card, and follow the card's own links only if you need more. If you already know what you want to change, [effects/CONTEXT.md](effects/CONTEXT.md) is quicker: it lists the cards for each kind of change.

## Cards

**Rules**, on the server

| Card | Open it for |
|---|---|
| [phase](objects/rules/phase.md) | the steps of a game and what moves it from one to the next |
| [role](objects/rules/role.md) | the eight characters, who knows whom, and the host's role switches |
| [room](objects/rules/room.md) | one game's state and rules, and every number that is written in more than one place |
| [room-manager](objects/rules/room-manager.md) | all open rooms, room codes, and which connection belongs to which player |

**Wire**, between server and client

| Card | Open it for |
|---|---|
| [socket-events](objects/wire/socket-events.md) | every message, who sends it and what it carries |
| [public-state](objects/wire/public-state.md) | the snapshot every player receives, and what it gives away early |
| [game-context](objects/wire/game-context.md) | the client's store and `useGame()` |

**Screens**, on the client

| Card | Open it for |
|---|---|
| [app-shell](objects/screens/app-shell.md) | which screen shows when, the top bar, sheets and messages, and when they close |
| [game-board](objects/screens/game-board.md) | the screens of a running game: choosing a team, voting, playing cards, the assassination, game over |
| [quest-reveal](objects/screens/quest-reveal.md) | the moment the quest cards are turned over, and its timing |
| [lobby](objects/screens/lobby.md) | the home screen, the lobby and the role picker |
| [look](objects/screens/look.md) | colors, type, shared classes, screen sizes, and what keeps it smooth |
| [lake](objects/screens/lake.md) | the water, the players as drops, the pictures on the cards, and how to make something move |
| [mini-game](objects/screens/mini-game.md) | Skull Dodge, which players can open while they wait |

**Processes**

| Card | Open it for |
|---|---|
| [run-and-check](processes/run-and-check.md) | running the game, putting it online, and which tests work |
| [start-game](processes/start-game.md) | from the host pressing Start to the first team proposal |
| [quest-round](processes/quest-round.md) | propose, vote, play, reveal, what ends the game, and what happens when someone leaves |
| [reconnect](processes/reconnect.md) | refreshes and dropped connections, and who keeps which seat |

## Names that are easy to confuse

| Name | What it means |
|---|---|
| `QUEST_REVEAL`, `QuestReveal.jsx`, `currentQuestReveal` | the phase, the component that shows it, and the field that holds the cards and result |
| `ROLE_REVEAL`, `fullReveal` | the phase where each player sees their own role, and everyone's roles, which are sent when the game ends |
| `test_quest_reveal.js`, `testQuestReveal.js` | both in `server/`. The first works. The second is out of date and always fails |
| `currentQuestIndex` | counts from 0, so quest 4 is index 3. During the reveal it has already moved on to the next quest |
| `playerId`, `socketId` | a player keeps their `playerId` for the whole game. The socket ID changes with every connection |
| host, leader | the host runs the room and can start or end the game. The leader picks the team, and changes every round |
| `leaveRoom` | in the client's store, the Leave button. In `RoomManager`, a dropped connection, where the seat is kept |
| `connected`, `missing`, `gone` | of a player in the public state: online now, offline while the game waits for them, and has left for good |
| Minion of Mordred, Mordred | two different Evil roles, `minion` and `mordred` |
| `Lake`, `lake` | the React component around all screens, and the engine that screens talk to |
| `GameBoard` | not a board any more. It only picks the screen for each phase of a running game |
| Brainrot, Skull Dodge, `MiniGame.jsx`, `skullDodge.js` | one thing: what the buttons say, what the game is called, the sheet around it, and the game itself |
| `RulesDrawer`, `VoteHistory`, `RoleSheet`, `LeaveSheet`, `AbsentSheet` | all of them are sheets that slide up from the bottom |
