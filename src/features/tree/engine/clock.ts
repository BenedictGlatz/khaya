// The one clock of the scene. Every animation is a function of the seconds since it began, so
// skipping it, or a slow device, never leaves anything half done.

interface Run {
    startedAt: number;
    duration: number;
    draw: (time: number) => void;
    onEnd: () => void;
}

/** Plays one animation at a time. */
export interface SceneClock {
    /** Plays an animation of some seconds; `draw` always gets its last moment too. */
    play: (duration: number, draw: (time: number) => void, onEnd: () => void) => void;
    /** Jumps to the end of what is playing. */
    finish: () => void;
    /** Leaves what is playing as it is, for a scene that goes away. */
    stop: () => void;
    /** Holds the time still while nobody sees the scene, and lets it go on from there. */
    setPaused: (isPaused: boolean) => void;
    isPlaying: () => boolean;
    /** How long the animation has been playing, in milliseconds. */
    elapsed: () => number;
}

/**
 * Creates the clock.
 * @returns The clock
 */
export const createClock = (): SceneClock => {
    let run: Run | null = null;
    // When the time was stopped; null while it runs.
    let pausedAt: number | null = null;
    let frame = 0;
    const finish = (): void => {
        const ending = run;
        if (!ending) return;
        cancelAnimationFrame(frame);
        ending.draw(ending.duration);
        run = null;
        ending.onEnd();
    };
    const step = (now: number): void => {
        if (!run || pausedAt !== null) return;
        const time = Math.max(0, now - run.startedAt) / 1000;
        if (time >= run.duration) {
            finish();
            return;
        }
        run.draw(time);
        frame = requestAnimationFrame(step);
    };
    return {
        play: (duration, draw, onEnd) => {
            cancelAnimationFrame(frame);
            run = { startedAt: pausedAt ?? performance.now(), duration, draw, onEnd };
            draw(0);
            if (pausedAt === null) frame = requestAnimationFrame(step);
        },
        finish,
        stop: () => {
            cancelAnimationFrame(frame);
            run = null;
        },
        setPaused: (isPaused) => {
            if (isPaused === (pausedAt !== null)) return;
            if (isPaused) {
                pausedAt = performance.now();
                cancelAnimationFrame(frame);
                return;
            }
            // The time nobody saw does not count.
            if (run && pausedAt !== null) {
                run.startedAt += performance.now() - pausedAt;
                frame = requestAnimationFrame(step);
            }
            pausedAt = null;
        },
        isPlaying: () => run !== null,
        elapsed: () => (run ? (pausedAt ?? performance.now()) - run.startedAt : 0),
    };
};
