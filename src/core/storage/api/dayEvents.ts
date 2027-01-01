// Tells when something of a day was stored, so that the points of the day can follow (#564).
const listeners = new Set<() => void>();

/**
 * Listens for changes of what the user did or noted: a card, a meal ticked off, a workout.
 * @param listener - Called after each change; it may come several times in a row
 * @returns Stops listening
 */
export const onDayChange = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

/** Says that something of a day was stored. */
export const announceDayChange = (): void => { listeners.forEach(listener => listener()); };
