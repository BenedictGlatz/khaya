// A form saves what still waits as it closes, and the page below loads its data at the same moment,
// often before the save is through. Pages listen here to load once more when it is.
const listeners = new Set<() => void>();

/**
 * Tells when a form that saves itself has closed and its changes are stored.
 * @param listener - Called once per closed form, if it saved anything
 * @returns A function that stops telling
 */
export const onClosingSave = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

/** Tells every listener that a closed form's changes are stored. */
export const announceClosingSave = (): void => {
    for (const listener of listeners) listener();
};
