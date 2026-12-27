import { useCallback, useEffect, useRef, useState } from 'react';

/** What moves, and for how many milliseconds already. */
export interface Motion<Kind> {
    kind: Kind;
    ms: number;
}

/** A motion under way: what it is, and how long it runs. */
interface RunningMotion<Kind> {
    kind: Kind;
    startedAt: number;
    length: number;
}

/**
 * The clock of one motion at a time. A new one takes the place of the one under way.
 * @returns What moves and for how many milliseconds already, or null while all is still; and `play`, which starts a motion.
 * With `delay` it stands at 0 that long first; below 0 it begins that far in. `peek` answers what moves at this very moment.
 */
export const useMotionClock = <Kind>(): { motion: Motion<Kind> | null; play: (kind: Kind, length: number, delay?: number) => void; peek: () => Motion<Kind> | null } => {
    const [running, setRunning] = useState<RunningMotion<Kind> | null>(null);
    const [ms, setMs] = useState(0);
    const latest = useRef<RunningMotion<Kind> | null>(null);

    useEffect(() => {
        if (!running) return undefined;
        let frame = 0;
        const tick = (): void => {
            const passed = Math.max(0, performance.now() - running.startedAt);
            if (passed >= running.length) {
                setRunning(null);
                return;
            }
            setMs(passed);
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [running]);

    const play = useCallback((kind: Kind, length: number, delay = 0): void => {
        const started = { kind, startedAt: performance.now() + delay, length };
        latest.current = started;
        setMs(Math.max(0, -delay));
        setRunning(started);
    }, []);
    const peek = useCallback((): Motion<Kind> | null => {
        if (!latest.current) return null;
        const { kind, startedAt, length } = latest.current;
        const passed = Math.max(0, performance.now() - startedAt);
        return passed < length ? { kind, ms: passed } : null;
    }, []);
    return { motion: running ? { kind: running.kind, ms } : null, play, peek };
};
