import { useCallback, useEffect, useState } from 'react';

/** A motion under way: what it is, and how long it runs. */
interface RunningMotion<Kind> {
    kind: Kind;
    startedAt: number;
    length: number;
}

/**
 * The clock of one motion at a time. A new one takes the place of the one under way.
 * @returns What moves and for how many milliseconds already, or null while all is still; and `play`, which starts a motion.
 * With `delay` it stands at 0 that long first.
 */
export const useMotionClock = <Kind>(): { motion: { kind: Kind; ms: number } | null; play: (kind: Kind, length: number, delay?: number) => void } => {
    const [running, setRunning] = useState<RunningMotion<Kind> | null>(null);
    const [ms, setMs] = useState(0);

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
        setMs(0);
        setRunning({ kind, startedAt: performance.now() + delay, length });
    }, []);
    return { motion: running ? { kind: running.kind, ms } : null, play };
};
