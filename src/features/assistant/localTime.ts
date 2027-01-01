const pad = (value: number): string => String(Math.floor(Math.abs(value))).padStart(2, '0');
const MINUTES_PER_HOUR = 60;

/**
 * A moment as the user's clock shows it, with the offset, as the tools want it: 2027-01-01T17:30+01:00.
 * @param date - The moment
 * @returns The text
 */
export const localTime = (date: Date): string => {
    const offset = -date.getTimezoneOffset();
    const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}${offset < 0 ? '-' : '+'}${pad(offset / MINUTES_PER_HOUR)}:${pad(offset % MINUTES_PER_HOUR)}`;
};
