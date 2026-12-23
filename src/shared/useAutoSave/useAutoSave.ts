import { useEffect, useRef } from 'react';
import { AUTO_SAVE_DELAY_MS } from '@core/constants';
import { announceClosingSave } from './closingSaves';

/** Stores a form's value; a promise is waited for before the next save. */
type SaveValue<Value> = (value: Value) => unknown;

/**
 * Saves a form by itself: a moment after the last change, and at once when the form closes, so
 * nothing waits for a button. What the form opened with is not saved again.
 * @param subject - What the form is filled with, such as the item's id; null while it is closed, still
 *   filling, or for something new, which has a button instead. A new subject starts afresh.
 * @param value - What to store, or null while something needed is missing; then the last saved state stays
 * @param save - Stores the value
 */
export const useAutoSave = <Value>(subject: string | number | null, value: Value | null, save: SaveValue<Value>): void => {
    const stored = useRef<{ subject: string | number | null; text: string | null }>({ subject: null, text: null });
    const waiting = useRef<{ run: () => void; timer: ReturnType<typeof setTimeout> } | null>(null);
    // One save after the other, so an older one never ends last.
    const lastSave = useRef<Promise<unknown>>(Promise.resolve());
    const hasSaved = useRef(false);
    const latest = useRef({ value, save });
    const text = value === null ? null : JSON.stringify(value);

    // Declared before the effect that reads it, so it runs first.
    useEffect(() => { latest.current = { value, save }; });

    useEffect(() => {
        const drop = (): void => {
            if (waiting.current) clearTimeout(waiting.current.timer);
            waiting.current = null;
        };
        if (stored.current.subject !== subject) {
            // Another item or none: what still waits belongs to the one before.
            waiting.current?.run();
            stored.current = { subject, text: subject === null ? null : text };
            return;
        }
        drop();
        const { value: changed, save: saveChanged } = latest.current;
        if (subject === null || changed === null || text === stored.current.text) return;
        const run = (): void => {
            drop();
            stored.current = { subject, text };
            hasSaved.current = true;
            lastSave.current = lastSave.current.then(() => saveChanged(changed)).catch(() => undefined);
        };
        waiting.current = { run, timer: setTimeout(run, AUTO_SAVE_DELAY_MS) };
    }, [subject, text]);

    useEffect(() => () => {
        waiting.current?.run();
        // Also for a save before this one: the page below may have loaded while the form was sliding away.
        if (hasSaved.current) void lastSave.current.then(announceClosingSave);
    }, []);
};
