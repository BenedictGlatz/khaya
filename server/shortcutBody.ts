/** What the bodies of the iOS Shortcuts for steps and sleep have in common (ADR 0074, ADR 0075). */

/** Why a body was refused, with the value that was sent, so the Shortcut shows what went wrong. */
export interface ShortcutBodyError {
    error: string;
    received?: unknown;
}

/**
 * Reads one or several values: Shortcuts gives them as a list, or as text with one on each line.
 * @param value - The field of the body
 * @returns The values, without empty ones
 */
export const readList = (value: unknown): unknown[] => {
    const items: unknown[] = Array.isArray(value) ? value : [value];
    return items
        .flatMap(item => (typeof item === 'string' ? item.split('\n').map(line => line.trim()) : [item]))
        .filter(item => item !== undefined && item !== null && item !== '');
};
