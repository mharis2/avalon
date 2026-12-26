import { useEffect, useRef } from 'react';

/*
 * Plays a moment that has a fixed length, like the quest reveal. `plan` gets at(ms, step) and says what
 * happens when. All times count from the start, so small delays never add up and the screen keeps pace
 * with the server. It starts when the screen opens, or later, when `ready` turns true.
 */
export default function useTimeline(plan, ready = true) {
    const latest = useRef(plan);
    latest.current = plan;
    useEffect(() => {
        if (!ready) return undefined;
        const timers = [];
        latest.current((ms, step) => timers.push(setTimeout(step, ms)));
        return () => timers.forEach(clearTimeout);
    }, [ready]);
}

// The beats before a big moment come closer and closer together. In milliseconds
export const HEARTBEATS = [500, 1000, 1420, 1760, 2030, 2240, 2400];
