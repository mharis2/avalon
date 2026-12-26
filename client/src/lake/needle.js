import { calm, TAU } from './shared';

const PULL = 90; // how hard it turns to the one it points at
const DRAG = 8;
const DRIFT = 0.55; // how fast it wanders while nobody is chosen

// The Assassin's dagger lies on the water like the needle of a compass. It drifts around the ring until somebody is
// chosen, and then swings to them. Hand it to lake.add().
export default class Needle {
    constructor(element) {
        this.element = element;
        this.angle = 0; // 0 is up, and it turns clockwise
        this.speed = 0;
        this.goal = null;
    }

    // middle: where it lies. spot: what it points at, or nothing. rim: from the middle to the edge of the nearest player
    lay(middle, spot, rim) {
        const across = spot ? spot.x - middle.x : 0;
        const down = spot ? spot.y - middle.y : 0;
        // Close to the middle there is no direction. That is where the one who was struck ends up
        if (Math.hypot(across, down) > 20) this.goal = Math.atan2(down, across) + TAU / 4;
        this.middle = middle;
        this.element.style.setProperty('--length', `${Math.min(116, rim * 1.15).toFixed(0)}px`);
        this.element.style.setProperty('--reach', `${Math.hypot(across, down).toFixed(0)}px`);
    }

    get busy() {
        return this.goal !== null && Math.abs(this.left()) + Math.abs(this.speed) > 0.01;
    }

    // The shorter way around to the goal
    left() {
        return Math.atan2(Math.sin(this.goal - this.angle), Math.cos(this.goal - this.angle));
    }

    draw(_, dt) {
        if (!this.middle) return;
        if (calm.matches) {
            this.angle = this.goal ?? 0;
        } else {
            const steps = Math.ceil(dt / 0.016);
            for (let i = 0; i < steps; i++) {
                const h = dt / steps;
                this.speed += (this.goal === null ? (DRIFT - this.speed) * 2 : this.left() * PULL - this.speed * DRAG) * h;
                this.angle += this.speed * h;
            }
        }
        const { x, y } = this.middle;
        this.element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${this.angle.toFixed(3)}rad)`;
    }
}
