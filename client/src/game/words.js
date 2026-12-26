// "Ivy, Max and Noor"
export function list(names) {
    if (names.length < 2) return names.join('');
    return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

// Players as part of a sentence, with yourself at the end: "Ivy, Max and you"
export function people(some, me) {
    const others = some.filter((p) => p.id !== me).map((p) => p.name);
    return list(others.length < some.length ? [...others, 'you'] : others);
}

// What it means for the others that someone left. outcome: see playerLeaves() in server/src/Room.js
export function aboutLeaving(name, outcome, { phase, players, currentLeader }, me) {
    const leader = currentLeader?.id === me ? 'you' : currentLeader?.name;
    switch (outcome) {
        case 'again': return `${name} left, so the roles are dealt again.`;
        case 'called-off': return `${name} left, so the team is called off. The crown moves to ${leader}.`;
        case 'crown': return `${name} left. The crown moves to ${leader}.`;
        case 'goes-on': return phase === 'ASSASSINATION'
            ? `${name} left. The Assassin can still choose them.`
            : `${name} left. The game goes on with ${players.filter((p) => !p.gone).length} players.`;
        default: return null; // before and after a game it changes nothing
    }
}

export const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
