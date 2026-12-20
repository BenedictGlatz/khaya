// How stressful a day was (#317), from 1 (relaxed) to 5 (very stressful). Pure, so the app and
// the MCP server read a stored day the same way.

/** A day's stress, from 1 (relaxed) to 5 (very stressful). */
export type StressLevel = 1 | 2 | 3 | 4 | 5;

/** Every level, lowest first. */
export const STRESS_LEVELS: readonly StressLevel[] = [1, 2, 3, 4, 5];

/**
 * Reads a stored stress level.
 * @param value - Whatever the day's tracking data holds
 * @returns The level, or null when the day has none
 */
export const readStressLevel = (value: unknown): StressLevel | null =>
    (STRESS_LEVELS as readonly unknown[]).includes(value) ? (value as StressLevel) : null;
