import { useCallback, useEffect, useRef, useState } from 'react';
import { playSound } from '@core/sound';
import { finishedBetween, timerView, withPauseToggled, withSetSkipped } from '@core/training';
import type { HoldTimer, TimerPhase, TimerView } from '@core/training';

// Often enough for the ring to move smoothly.
const LOOK_MS = 100;
// The last seconds that are heard.
const COUNTDOWN_SECONDS = 3;

/** What {@link useHoldTimer} gives. */
export interface HoldTimerControls {
    view: TimerView;
    isPaused: boolean;
    togglePause: () => void;
    skip: (by: 1 | -1) => void;
}

/**
 * Runs a timer: it is looked at again and again, tells which sets ran out and lets the last seconds be heard. It goes by the
 * clock, so after the phone was locked everything that ran out meanwhile comes at once, with one sound.
 * @param start - Makes the timer, once
 * @param isOn - Whether it runs; false while its page slides away
 * @param onFinished - Called with the sets that ran out
 * @param onOver - Called when nothing is left
 * @returns See {@link HoldTimerControls}
 */
export const useHoldTimer = (start: () => HoldTimer, isOn: boolean, onFinished: (sets: TimerPhase[]) => void, onOver: () => void): HoldTimerControls => {
    const [timer, setTimer] = useState(start);
    const [now, setNow] = useState(() => timer.runningSince ?? Date.now());
    const lastLook = useRef(now);
    const callbacks = useRef({ onFinished, onOver });
    useEffect(() => { callbacks.current = { onFinished, onOver }; });

    const look = useCallback((at: number): void => {
        const [before, after] = [timerView(timer, lastLook.current), timerView(timer, at)];
        const finished = finishedBetween(timer, lastLook.current, at);
        lastLook.current = at;
        setNow(at);
        if (finished.length > 0) {
            callbacks.current.onFinished(finished);
            playSound('done');
        } else if (before.phase?.kind === 'partner' && after.phase !== before.phase) {
            // The change is heard as the end of one's own round is.
            playSound('done');
        } else if (after.phase && after.secondsLeft <= COUNTDOWN_SECONDS && after.secondsLeft !== before.secondsLeft) {
            playSound('tick');
        }
        if (!after.phase) callbacks.current.onOver();
    }, [timer]);

    const isRunning = isOn && timer.runningSince !== null;
    useEffect(() => {
        if (!isRunning) return;
        const interval = setInterval(() => look(Date.now()), LOOK_MS);
        return () => clearInterval(interval);
    }, [isRunning, look]);

    // What ran out since the last look counts before the timer is moved.
    const change = (to: (at: number) => HoldTimer): void => {
        const at = Date.now();
        look(at);
        const next = to(at);
        setTimer(next);
        if (!timerView(next, at).phase) callbacks.current.onOver();
    };

    return {
        view: timerView(timer, now),
        isPaused: timer.runningSince === null,
        togglePause: () => change(at => withPauseToggled(timer, at)),
        skip: by => change(at => withSetSkipped(timer, by, at)),
    };
};
