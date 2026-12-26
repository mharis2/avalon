import { picture } from './paint';
import seating, { largestInside } from './seating';
import { calm, rgb } from './shared';
import Splash from './splash';
import Water, { MOODS } from './water';

const SPRING = 120; // how hard a drop is pulled to its seat
const DRAG = 13;

/*
 * The lake keeps living while screens come and go. React shows the words and the buttons. This moves
 * everything on the water, so one loop draws each frame and nothing has to re-render for it.
 */
class Lake {
    constructor() {
        this.mood = 'dawn';
        this.busy = true;
        this.painters = new Set(); // cards and the island: anything with draw(seconds, dt) and busy
        this.drops = new Map(); // player ID → drop. They stay between screens, so players glide from one to the next
        this.middle = { x: 0, y: 0, r: 0, goal: 0 }; // the water that joins a team
        this.table = null; // the part of the screen that players sit in
        this.plan = {};
        this.dots = 2; // steps in a pixel that the screen can show
        this.frame = this.frame.bind(this);
        this.arrange = this.arrange.bind(this);
    }

    // ─── Life ─────────────────────────────────────────────────────
    start(root, waterCanvas, splashCanvas) {
        this.root = root;
        this.water = new Water(waterCanvas, this.mood);
        this.splash = new Splash(splashCanvas);
        this.showInk();

        const size = new ResizeObserver(() => this.resize());
        const touch = (e) => this.ring({ x: e.clientX, y: e.clientY }, 0.9);
        size.observe(root);
        root.addEventListener('pointerdown', touch);
        this.last = performance.now();
        this.request = requestAnimationFrame(this.frame);

        // Drawing a picture for the first time takes a moment. Do it now and not in the middle of a reveal.
        const early = setTimeout(() => ['back', 'success', 'fail'].forEach(picture), 1200);

        return () => {
            clearTimeout(early);
            cancelAnimationFrame(this.request);
            root.removeEventListener('pointerdown', touch);
            size.disconnect();
            this.water.destroy();
            this.water = null;
        };
    }

    // While something else covers the screen there is no need to draw
    rest(on) {
        this.resting = on;
        this.busy = true;
    }

    resize() {
        this.width = this.root.clientWidth;
        this.height = this.root.clientHeight;
        if (!this.width || !this.height) return;
        this.dots = Math.max(2, window.devicePixelRatio || 1);
        this.water.resize(this.width, this.height);
        this.arrange();
        this.draw(performance.now() / 1000, 0); // a resized canvas is empty until it is drawn again
    }

    add(painter) {
        this.painters.add(painter);
        painter.draw(performance.now() / 1000, 0);
        return () => this.painters.delete(painter);
    }

    // ─── What screens can do ──────────────────────────────────────
    // spot: an element, a player ID, or { x, y }. Without one, the middle of the screen
    at(spot) {
        if (typeof spot === 'string') return this.drops.get(spot) || this.at();
        if (spot instanceof Element) {
            const box = spot.getBoundingClientRect();
            return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
        }
        return spot || { x: this.width / 2, y: this.height / 2 };
    }

    ring(spot, strength) {
        const { x, y } = this.at(spot);
        this.water?.ring(x, y, strength);
        this.busy = true;
    }

    flood(mood, spot) {
        if (mood === this.mood) return;
        this.mood = mood;
        if (!this.water) return;
        const { x, y } = this.at(spot);
        this.water.flood(mood, x, y);
        this.inkDue = true;
        this.busy = true;
    }

    burst(spot, options) {
        this.splash?.burst({ ...this.at(spot), ...options });
    }

    // The text changes color when the flood has reached most of it
    showInk() {
        const { colors, pale } = MOODS[this.mood];
        this.inkDue = false;
        this.root.classList.toggle('pale', Boolean(pale));
        this.root.dataset.mood = this.mood;
        this.root.style.background = `linear-gradient(${colors.slice(0, 3).join(', ')})`; // seen only without WebGL
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors[0]);
    }

    // ─── Players ──────────────────────────────────────────────────
    /*
     * Seats the players inside `pool`, an element that takes up the free space on the screen.
     * players: [{ id, element, color, slot, order, scale, large }]. slot counts clockwise from the bottom, and
     * order is the place inside the team, or -1. large: fills the middle of the ring.
     * center: the size of what stands in the middle. It gets --tall, the height that is left for it.
     */
    seat(pool, options) {
        const key = JSON.stringify([options.label, options.open, options.center, ...options.players.map(({ id, slot, order, scale, large }) => [id, slot, order, scale, large])]);
        const known = this.table?.pool === pool;
        if (known && this.table.key === key) {
            // Most renders only change a word or a color, and measuring the page takes time
            for (const { id, color } of options.players) this.drops.get(id).goalColor = rgb(color);
            this.busy = true;
            return;
        }
        if (!known) {
            this.poolSize?.disconnect();
            this.poolSize = new ResizeObserver(this.arrange);
            this.poolSize.observe(pool);
        }
        this.table = { pool, key, ...options };

        const box = pool.getBoundingClientRect();
        const here = new Set(options.players.map((p) => p.id));
        for (const [id, drop] of this.drops) {
            if (!here.has(id)) Object.assign(drop, { goal: 0, element: null });
        }
        for (const { id, element, color } of options.players) {
            let drop = this.drops.get(id);
            if (!drop) {
                drop = {
                    x: box.left + box.width / 2,
                    y: box.top + box.height / 2,
                    vx: 0,
                    vy: 0,
                    r: 0,
                    color: rgb(color),
                    phase: this.drops.size * 1.7,
                };
                this.drops.set(id, drop);
                element.dataset.fresh = '';
            }
            Object.assign(drop, { element, place: null, goalColor: rgb(color) });
        }
        this.arrange();
        this.move(performance.now() / 1000, 0); // so new elements never show in the wrong place
        this.busy = true;
    }

    unseat(pool) {
        if (this.table?.pool !== pool) return;
        this.poolSize.disconnect();
        this.table = null;
        this.middle.goal = 0;
        for (const drop of this.drops.values()) Object.assign(drop, { goal: 0, element: null });
    }

    arrange() {
        if (!this.table) return;
        const { pool, players, label, open, center, onArrange } = this.table;
        const box = pool.getBoundingClientRect();
        if (!box.width || !box.height) return;

        const wanted = { width: box.width, height: box.height, places: players.map(({ slot, order }) => ({ slot, order })), label, open, center };
        const key = JSON.stringify(wanted);
        if (this.plan.key !== key) this.plan = { key, ...seating(wanted) };
        const { r, middle, seats, step, between, inner } = this.plan;

        const x = box.left + box.width / 2;
        const y = box.top + (box.height - label) / 2;
        const sizes = players.map(({ scale = 1 }, i) => ({ ...seats[i], r: r * scale }));
        players.forEach(({ id, element, large }, i) => {
            const { inside, room } = seats[i];
            const goal = large ? largestInside(sizes.filter((_, j) => j !== i), 66) : sizes[i].r;
            Object.assign(this.drops.get(id), { goalX: x + seats[i].x, goalY: y + seats[i].y, goal });

            // Touch areas end where the next player begins
            const touch = Math.min(inside ? between : step, Math.max(64, goal * 2.2));
            const { style } = element.firstElementChild;
            style.setProperty('--r', `${goal.toFixed(1)}px`);
            style.setProperty('--room', `${Math.floor(room)}px`);
            style.setProperty('--touch', `${Math.floor(touch)}px`);
        });
        Object.assign(this.middle, { x, y: y + inner.y, goal: middle });
        pool.style.setProperty('--middle', `${y + inner.y - box.top}px`);
        pool.style.setProperty('--tall', `${inner.height}px`);
        pool.classList.toggle('tight', r < 25);
        const seatOf = (id) => {
            const i = players.findIndex((p) => p.id === id);
            return i < 0 ? null : { x: x + seats[i].x, y: y + seats[i].y };
        };
        onArrange?.({ x, y, r, seatOf });
        this.busy = true;
    }

    // ─── The loop ─────────────────────────────────────────────────
    frame(now) {
        this.request = requestAnimationFrame(this.frame);
        if (this.resting) {
            this.last = now;
            return;
        }
        const ms = now - this.last;
        // 60 frames a second are enough on faster screens, and 30 while the water only drifts. That saves battery.
        if (ms < (this.busy ? 10 : 28)) return;
        this.last = now;
        if (this.busy) this.water.adapt(ms);

        const dt = Math.min(ms, 400) / 1000;
        const moving = this.move(now / 1000, dt);
        this.draw(now / 1000, dt);
        this.busy = moving || Boolean(this.water.flooding) || this.water.rings.length > 0 || [...this.painters].some((p) => p.busy);

        const { flooding } = this.water;
        if (this.inkDue && (!flooding || flooding.radius > this.height * 0.34)) this.showInk();
    }

    move(seconds, dt) {
        const steps = Math.ceil(dt / 0.016); // springs need small steps, also when frames are slow
        const h = dt / steps;
        let moving = false;
        for (const [id, drop] of this.drops) {
            if (calm.matches) {
                Object.assign(drop, { x: drop.goalX, y: drop.goalY, r: drop.goal, vx: 0, vy: 0 });
            } else {
                for (let i = 0; i < steps; i++) {
                    drop.vx += ((drop.goalX - drop.x) * SPRING - drop.vx * DRAG) * h;
                    drop.vy += ((drop.goalY - drop.y) * SPRING - drop.vy * DRAG) * h;
                    drop.x += drop.vx * h;
                    drop.y += drop.vy * h;
                }
                drop.r += (drop.goal - drop.r) * Math.min(1, dt * 7);
            }
            drop.color = drop.color.map((v, i) => v + (drop.goalColor[i] - v) * Math.min(1, dt * 7));
            drop.driftX = calm.matches ? 0 : Math.sin(seconds * 1.3 + drop.phase) * 2.5;
            drop.driftY = calm.matches ? 0 : Math.cos(seconds * 1.1 + drop.phase * 2) * 3;
            if (drop.element) {
                // Whole dots keep the letters sharp, and a drop that only drifts rarely gets to the next one
                const place = `translate(${this.whole(drop.x + drop.driftX)}px, ${this.whole(drop.y + drop.driftY)}px)`;
                if (place !== drop.place) drop.element.style.transform = place;
                drop.place = place;
            } else if (drop.r < 1) {
                this.drops.delete(id);
                continue;
            }
            moving ||= Math.abs(drop.goalX - drop.x) + Math.abs(drop.goalY - drop.y) + Math.abs(drop.goal - drop.r) > 0.6
                || Math.abs(drop.vx) + Math.abs(drop.vy) > 6;
        }
        const { middle } = this;
        middle.r += (middle.goal - middle.r) * (calm.matches ? 1 : Math.min(1, dt * 6));
        return moving || Math.abs(middle.goal - middle.r) > 0.6;
    }

    whole(pixels) {
        return Math.round(pixels * this.dots) / this.dots;
    }

    draw(seconds, dt) {
        const { middle, water } = this;
        const drops = [...this.drops.values()].map((d) => ({ x: d.x + d.driftX, y: d.y + d.driftY, r: d.r, color: d.color }));
        if (middle.r > 2) drops.unshift({ x: middle.x, y: middle.y, r: middle.r, color: [1, 1, 1] });
        water.draw(seconds, dt, drops);
        this.root.classList.toggle('still', !water.gl);
        for (const painter of this.painters) painter.draw(seconds, dt);
    }
}

export default new Lake();
