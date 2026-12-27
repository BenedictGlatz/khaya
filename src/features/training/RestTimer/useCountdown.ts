import { useEffect, useRef, useState } from 'react';

// Often enough for the ring to move smoothly.
const LOOK_MS = 100;
// Noticed later than this, the end was missed, as with the phone locked: a sound would only puzzle.
const MISSED_AFTER_MS = 2000;

/**
 * Counts down to a time by the clock, so that it is right again after the phone was locked.
 * @param endsAt - The time, in milliseconds
 * @param onOver - Called once when it is reached; `wasMissed` when that is a while ago
 * @returns The milliseconds left, 0 at the end
 */
export const useCountdown = (endsAt: number, onOver: (wasMissed: boolean) => void): number => {
    const [now, setNow] = useState(() => Date.now());
    const callback = useRef(onOver);
    useEffect(() => { callback.current = onOver; });

    useEffect(() => {
        const timer = setInterval(() => {
            const time = Date.now();
            setNow(time);
            if (time < endsAt) return;
            clearInterval(timer);
            callback.current(time - endsAt > MISSED_AFTER_MS);
        }, LOOK_MS);
        return () => clearInterval(timer);
    }, [endsAt]);

    return Math.max(0, endsAt - now);
};
