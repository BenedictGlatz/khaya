// Tells when something was stored that others follow: the points follow the day (ADR 0086), Start and the tree's page follow the points.

/** What can be listened to. */
export interface ChangeEvent {
    /** Calls back after each change, which may come several times in a row; returns what stops it. */
    listen: (listener: () => void) => (() => void);
    announce: () => void;
}

const changeEvent = (): ChangeEvent => {
    const listeners = new Set<() => void>();
    return {
        listen: listener => {
            listeners.add(listener);
            return () => { listeners.delete(listener); };
        },
        announce: () => { listeners.forEach(listener => listener()); },
    };
};

/** What the user did or noted: a card, a meal ticked off, a workout, a planted seed. */
export const { listen: onDayChange, announce: announceDayChange } = changeEvent();

/** The tree's points or its planting. */
export const { listen: onTreeChange, announce: announceTreeChange } = changeEvent();
