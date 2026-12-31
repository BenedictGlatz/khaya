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
    const finish = (): void => {
        const ending = run;
        if (!ending) return;
        ending.draw(ending.duration);
        run = null;
        ending.onEnd();
    };
    return {
        play: (duration, draw, onEnd) => {
            const own: Run = { startedAt: performance.now(), duration, draw, onEnd };
            run = own;
            const step = (now: number): void => {
                if (run !== own) return;
                const time = Math.max(0, now - own.startedAt) / 1000;
                if (time >= duration) {
                    finish();
                    return;
                }
                draw(time);
                requestAnimationFrame(step);
            };
            draw(0);
            requestAnimationFrame(step);
        },
        finish,
        stop: () => { run = null; },
        isPlaying: () => run !== null,
        elapsed: () => (run ? performance.now() - run.startedAt : 0),
    };
};
