/*
 * The rules as players read them. The server decides everything (server/src/constants.js and gameLogic.js).
 * These are copies to show, so change both together.
 */

// Players → how many are Good and how many are Evil
export const SIDES = { 5: [3, 2], 6: [4, 2], 7: [4, 3], 8: [5, 3], 9: [6, 3], 10: [6, 4] };

// Players → the size of the team for each quest
export const TEAM_SIZES = {
    5: [2, 3, 2, 3, 3],
    6: [2, 3, 4, 3, 4],
    7: [2, 3, 3, 4, 4],
    8: [3, 4, 4, 5, 5],
    9: [3, 4, 4, 5, 5],
    10: [3, 4, 4, 5, 5],
};

export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 10;

// playerCount: the one from the server, because it can differ from the players you see after someone left
export const needsTwoFails = (questIndex, playerCount) => questIndex === 3 && playerCount >= 7;

// short: for where there is little room
export const ROLES = {
    merlin: { name: 'Merlin', team: 'good', line: 'Knows who is Evil, except Mordred. Has to stay hidden from the Assassin.' },
    percival: { name: 'Percival', team: 'good', line: 'Sees Merlin and Morgana, but not which is which.' },
    loyalServant: { name: 'Loyal Servant', short: 'Servant', team: 'good', line: 'Knows nothing, and has to work out who to trust.' },
    assassin: { name: 'Assassin', team: 'evil', line: 'Gets one strike at Merlin if Good wins three quests.' },
    morgana: { name: 'Morgana', team: 'evil', line: 'Looks like Merlin to Percival.' },
    mordred: { name: 'Mordred', team: 'evil', line: 'Is hidden from Merlin.' },
    oberon: { name: 'Oberon', team: 'evil', line: 'Does not know the rest of Evil, and they do not know Oberon.' },
    minion: { name: 'Minion of Mordred', short: 'Minion', team: 'evil', line: 'Knows the rest of Evil, except Oberon.' },
};

// "Merlin", "the Assassin", "a Loyal Servant"
export function titled(key) {
    const article = { assassin: 'the ', loyalServant: 'a ', minion: 'a ' }[key] || '';
    return article + ROLES[key].name;
}

// The characters a host can switch on and off. Everyone else is a Loyal Servant or a Minion
export const OPTIONAL_ROLES = ['merlin', 'percival', 'assassin', 'morgana', 'mordred', 'oberon'];

export const WIN_REASONS = {
    three_quests_passed: 'Three quests succeeded',
    three_quests_failed: 'Three quests failed',
    five_rejections: 'Five teams in a row were rejected',
    merlin_assassinated: 'The Assassin found Merlin',
    merlin_survived: 'The Assassin struck the wrong player',
    assassin_gone: 'The Assassin left before the strike',
};
