import { TAU } from './shared';

/*
 * Where the players sit on the water. Only numbers: nothing here draws or reads the page.
 *
 * Drops that run together are a team, so nobody else may look joined to it. seating() tries sizes
 * from large to small and takes the first one that keeps everybody else clear.
 */

const NORMAL = 29; // radius of a drop on a phone
const LARGEST = 42;
const SMALLEST = 14;

// Seats at equal steps along an oval, clockwise from the bottom, so nobody bunches up at its narrow ends
function rim(rx, ry, count) {
    const points = [];
    const walked = [];
    let sum = 0;
    for (let i = 0; i <= 240; i++) {
        const angle = Math.PI / 2 + (i * TAU) / 240;
        const point = { x: rx * Math.cos(angle), y: ry * Math.sin(angle) };
        if (i) sum += Math.hypot(point.x - points[i - 1].x, point.y - points[i - 1].y);
        points.push(point);
        walked.push(sum);
    }
    return {
        step: sum / count,
        seats: Array.from({ length: count }, (_, k) => points[walked.findIndex((w) => w >= (sum * k) / count - 1e-6)]),
    };
}

const STEPS = Array.from({ length: 17 }, (_, i) => 0.1 + i * 0.05);

// The water joins two drops when this sum stays above 0.96 all the way between them (see the end of the
// shader in water.js). 0.84 leaves room for their drift.
function standApart(drops) {
    const sum = (x, y) => drops.reduce((s, o) => s + (o.r * o.r) / ((x - o.x) ** 2 + (y - o.y) ** 2 + 1), 0);
    return drops.every((a, i) => drops.every((b, j) => (
        j <= i || (a.inside && b.inside) || STEPS.some((t) => sum(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t) < 0.84)
    )));
}

const NAME_ROW = 21; // names inside a team that are closer in height than this share a row, and so its width
const NAME_HALF = 23; // half the width of a name with five letters

// How far the members of a team sit from its middle: as wide as the ring allows, and never too close for their names
function spread(team, scale, ring) {
    if (team < 2) return { wide: 0, high: 0 };
    const high = Math.max((team > 3 ? 45 : 35) * scale, NAME_ROW / (1 - Math.cos(TAU / team)));
    return { high, wide: Math.max(high * Math.min(1.7, ring), NAME_HALF / Math.sin(Math.PI / team)) };
}

const SQUEEZE = 0.7; // what stands in the middle keeps this much of its height before the drops get smaller

// Where it can stand. A player with room for a short name beside it is no trouble, and the others end its space
function placeInside(center, seats, label, wanted) {
    if (!center) return { y: 0, width: 0, height: 0 };
    let top = -Infinity;
    let bottom = Infinity;
    for (const { x, y, r } of seats) {
        if (Math.abs(x) - center.width / 2 - 4 >= Math.max(r, wanted / 2)) continue;
        if (y < 0) top = Math.max(top, y + r + label + 2);
        else bottom = Math.min(bottom, y - r - 4);
    }
    const height = Math.max(0, Math.min(center.height, bottom - top));
    return { y: Math.min(Math.max(0, top + height / 2), bottom - height / 2), width: center.width, height };
}

// How wide a name can be. On the rim it hangs below its drop, and inside a team it lies on top of it
function roomForName(a, seats, label, edge, inner) {
    let half = a.inside ? Math.hypot(a.x, a.y) + a.r : Math.min(75, edge - Math.abs(a.x) - 4);
    const top = a.y + a.r + 3;
    const bottom = top + label - 5;
    if (inner.height && Math.max(top - inner.y, inner.y - bottom) < inner.height / 2 + 4) {
        half = Math.min(half, Math.abs(a.x) - inner.width / 2 - 4);
    }
    for (const b of seats) {
        if (b === a || (a.inside && !b.inside)) continue;
        const across = Math.abs(b.x - a.x);
        if (a.inside) {
            if (Math.abs(b.y - a.y) < NAME_ROW) half = Math.min(half, across / 2 - 1);
            continue;
        }
        const reach = b.inside ? b.r * 1.3 : b.r; // the water around a team is wider than its drops
        const above = Math.max(top - b.y, b.y - bottom, 0); // from the name to the middle of that drop
        if (above < reach) half = Math.min(half, across - Math.sqrt(reach ** 2 - above ** 2) - 2);
        if (!b.inside && Math.abs(b.y + b.r - a.y - a.r) < label - 5) half = Math.min(half, across / 2 - 2);
    }
    return Math.max(36, 2 * half);
}

/*
 * width, height: the free space, in pixels
 * places: for each player, { slot } on the rim or { order } inside the team
 * label: height of a name in pixels
 * open: leave a small empty drop in the middle, as a place to gather a team
 * center: { width, height } of something that stands in the middle, like a number
 *
 * Returns the radius of a drop, the radius of the water that joins a team, a seat for each player with the
 * room for its name, the distance between neighbors on the rim (step) and inside the team (between), and
 * the room for the center (inner).
 * Seats are counted from the middle of the rim, which sits label / 2 above the middle of the space.
 */
export default function seating({ width, height, places, label, open, center }) {
    const count = places.length;
    const team = places.filter((p) => p.order >= 0).length;
    const free = (height - 10 - label) / 2;
    const largest = Math.round(Math.max(NORMAL, Math.min(LARGEST, Math.min(width, height) / 12.5)));
    const wanted = label > 30 ? 56 : 44; // room for a short name, or for a role below it

    const attempt = (r) => {
        const scale = r / NORMAL;
        const rx = Math.max(20, Math.min(width / 2 - r - 14, (152 * largest) / NORMAL));
        const ry = Math.max(20, Math.min(rx, free - r));
        const { seats: around, step } = rim(rx, ry, count);
        const { wide, high } = spread(team, scale, rx / ry);
        const middle = (team ? 22 + team * 5 : open ? 20 : 0) * scale;
        const seats = places.map(({ slot, order }) => {
            if (!(order >= 0)) return { ...around[slot], r, inside: false };
            const angle = -Math.PI / 2 + (order * TAU) / team;
            return { x: wide * Math.cos(angle), y: high * Math.sin(angle), r, inside: true };
        });
        const inner = placeInside(center, seats, label, wanted);
        for (const seat of seats) seat.room = roomForName(seat, seats, label, width / 2, inner);
        const members = seats.filter((seat) => seat.inside);
        const gaps = members.flatMap((a, i) => members.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y)));
        const between = Math.min(...gaps);
        return { r, middle, seats, step, between, inner };
    };

    let first = null;
    for (let r = largest; r >= SMALLEST; r--) {
        const found = attempt(r);
        const { seats, middle, inner } = found;
        if (!standApart(middle > 2 ? [...seats, { x: 0, y: 0, r: middle, inside: true }] : seats)) continue;
        if (r > 16 && center && inner.height < center.height * SQUEEZE) continue;
        if (r <= 16 || seats.every((seat) => seat.inside || seat.room >= wanted)) return first && r <= 16 ? first : found;
        first ||= found;
    }
    return first || attempt(SMALLEST);
}

// How large one drop in the middle can get while it stays clear of the others and of all names
export function largestInside(others, wish) {
    const clear = (r) => standApart([...others, { x: 0, y: 0, r, inside: true }]) && others.every((o) => (
        Math.hypot(o.x, o.y + o.r + 20) > r + 4 && Math.hypot(o.x, o.y - r - 26) > o.r + 2
    ));
    let r = wish;
    while (r > 30 && !clear(r)) r -= 2;
    return r;
}
