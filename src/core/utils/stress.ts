// How stressful a day was (#317), from 1 (relaxed) to 5 (very stressful). Pure, so the app and
// the MCP server read a stored day the same way.

/** A day's stress, from 1 (relaxed) to 5 (very stressful). */
export type StressLevel = 1 | 2 | 3 | 4 | 5;

/** Every level, lowest first. */
export const STRESS_LEVELS: readonly StressLevel[] = [1, 2, 3, 4, 5];

/** What a day counts as until it is rated: only the days that were different need a tap. */
export const DEFAULT_STRESS_LEVEL: StressLevel = 3;

/**
 * Reads a stored stress level.
 * @param value - Whatever the day's tracking data holds
 * @returns The level, or null when the day has none
 */
export const readStressLevel = (value: unknown): StressLevel | null =>
    (STRESS_LEVELS as readonly unknown[]).includes(value) ? (value as StressLevel) : null;

/**
 * How stressful a day was.
 * @param levels - The level of each rated day, by its date
 * @param date - The day, as 'YYYY-MM-DD'
 * @returns Its level, or {@link DEFAULT_STRESS_LEVEL} while it is not rated
 */
export const stressOn = (levels: Partial<Record<string, StressLevel>>, date: string): StressLevel =>
    readStressLevel(levels[date]) ?? DEFAULT_STRESS_LEVEL;
