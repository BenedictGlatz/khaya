/**
 * Checking what Claude passes to a tool. A wrong argument is not a protocol
 * error: the tool answers with `isError` and a sentence saying what is wrong,
 * so Claude can correct itself and call again.
 */
import type { ISODate } from '@core/storage/types';
import { fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { MEAL_SLOT_ORDER, SUPPLEMENTS_SLOT } from '@core/constants';

/** A mistake in a tool's arguments; its message goes back to Claude. */
export class ToolInputError extends Error {}

/** A tool's arguments as they arrive: any JSON object. */
export type ToolArguments = Record<string, unknown>;

// 'snack1', 'snack2', …: the planner's numbered snack slots.
const SNACK_SLOT = /^snack[1-9]\d{0,2}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * A required calendar date.
 * @param args - The tool's arguments
 * @param name - The argument's name
 * @returns The date as YYYY-MM-DD
 */
export const dateArgument = (args: ToolArguments, name: string): string => {
    const value = args[name];
    // Round-tripping through a Date rejects days that do not exist, such as 2026-02-30.
    if (typeof value !== 'string' || !ISO_DATE.test(value) || toLocalISODate(fromLocalISODate(value)) !== value) {
        throw new ToolInputError(`"${name}" must be a date written YYYY-MM-DD.`);
    }
    return value;
};

/**
 * An optional calendar date.
 * @param args - The tool's arguments
 * @param name - The argument's name
 * @returns The date as YYYY-MM-DD, or null when the argument is missing
 */
export const optionalDateArgument = (args: ToolArguments, name: string): string | null =>
    (args[name] === undefined || args[name] === null ? null : dateArgument(args, name));

/**
 * A required meal slot: breakfast, lunch, dinner, supplements or a numbered snack.
 * @param args - The tool's arguments
 * @param name - The argument's name
 * @returns The slot key
 */
export const slotArgument = (args: ToolArguments, name: string): string => {
    const value = args[name];
    if (typeof value === 'string' && ((MEAL_SLOT_ORDER as readonly string[]).includes(value) || value === SUPPLEMENTS_SLOT || SNACK_SLOT.test(value))) {
        return value;
    }
    throw new ToolInputError(`"${name}" must be breakfast, lunch, dinner, supplements or snack1, snack2, ….`);
};

/**
 * An optional meal slot.
 * @param args - The tool's arguments
 * @param name - The argument's name
 * @returns The slot key, or null when the argument is missing
 */
export const optionalSlotArgument = (args: ToolArguments, name: string): string | null =>
    (args[name] === undefined || args[name] === null ? null : slotArgument(args, name));

/**
 * A number within limits, or its default when missing.
 * @param args - The tool's arguments
 * @param name - The argument's name
 * @param limits - The smallest and largest allowed value, and the default
 * @param limits.min - The smallest allowed value
 * @param limits.max - The largest allowed value
 * @param limits.fallback - The value when the argument is missing; none makes it required
 * @returns The number
 */
export const numberArgument = (
    args: ToolArguments,
    name: string,
    limits: { min: number; max: number; fallback?: number },
): number => {
    const value = args[name];
    if ((value === undefined || value === null) && limits.fallback !== undefined) return limits.fallback;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < limits.min || value > limits.max) {
        throw new ToolInputError(`"${name}" must be a number from ${limits.min} to ${limits.max}.`);
    }
    return value;
};

/**
 * A required, non-empty text.
 * @param args - The tool's arguments
 * @param name - The argument's name
 * @param maxLength - The longest allowed text
 * @returns The text, trimmed
 */
export const textArgument = (args: ToolArguments, name: string, maxLength: number): string => {
    const value = args[name];
    if (typeof value !== 'string' || value.trim() === '' || value.trim().length > maxLength) {
        throw new ToolInputError(`"${name}" must be a text of 1 to ${maxLength} characters.`);
    }
    return value.trim();
};

/**
 * A required list of objects, each checked by the caller.
 * @param args - The tool's arguments
 * @param name - The argument's name
 * @param maxItems - The most items allowed
 * @returns The items
 */
export const objectListArgument = (args: ToolArguments, name: string, maxItems: number): ToolArguments[] => {
    const value = args[name];
    const isObjectList = Array.isArray(value)
        && value.every(item => typeof item === 'object' && item !== null && !Array.isArray(item));
    if (!isObjectList || value.length > maxItems) {
        throw new ToolInputError(`"${name}" must be a list of at most ${maxItems} objects.`);
    }
    return value as ToolArguments[];
};

// The user's day can begin up to 14 hours before the server's.
const EARLIEST_ZONE_MS = 14 * 60 * 60 * 1000;

/**
 * A day something can have happened on: not one that has begun nowhere yet.
 * @param args - The tool's arguments
 * @param now - The current time in milliseconds
 * @returns The day
 */
export const pastDateArgument = (args: ToolArguments, now: number): ISODate => {
    const date = dateArgument(args, 'date');
    if (date > new Date(now + EARLIEST_ZONE_MS).toISOString().slice(0, 'YYYY-MM-DD'.length)) {
        throw new ToolInputError(`${date} is still to come: only what happened can be logged.`);
    }
    return date;
};
