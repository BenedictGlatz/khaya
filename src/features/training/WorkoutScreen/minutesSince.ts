const MINUTE_MS = 60_000;

/**
 * How long a workout has been under way.
 * @param startedAt - When it was started, as an ISO time
 * @param now - The time now
 * @returns Whole minutes, at least one
 */
export const minutesSince = (startedAt: string, now: Date): number => Math.max(1, Math.round((now.getTime() - new Date(startedAt).getTime()) / MINUTE_MS));
