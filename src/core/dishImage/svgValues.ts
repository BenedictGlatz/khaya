/**
 * Checks and rewrites the attribute values of a dish picture (#288): numbers,
 * path data, point lists, transforms and colours. Each function returns the
 * value as the stored picture will carry it, or an error for Claude.
 */
import { DISH_IMAGE_COLORS } from '@core/constants/dishImagePalette';

/** A value rewritten for storage, or why it is refused. */
export type ValueResult = { ok: true; value: string } | { ok: false; error: string };

// Numbers keep at most this many decimals; more is invisible at 48 × 48.
const DECIMALS = 2;
// A plain number: optional sign, digits with an optional fraction, or a bare fraction.
const NUMBER = /[+-]?(?:\d+\.?\d*|\.\d+)/y;

/**
 * Writes a number short and the same way every time: two decimals at most,
 * no trailing zeros, and no "-0".
 * @param value - The number
 * @returns The number as text
 */
export const formatNumber = (value: number): string => {
    const rounded = Number(value.toFixed(DECIMALS));
    return Object.is(rounded, -0) || rounded === 0 ? '0' : String(rounded);
};

/**
 * Reads a list of numbers separated by spaces or commas, as in `points` and `viewBox`.
 * @param text - The list
 * @returns The numbers, or null when anything else is in it
 */
export const readNumberList = (text: string): number[] | null => {
    const numbers: number[] = [];
    let position = 0;
    for (;;) {
        while (position < text.length && /[\s,]/.test(text[position] ?? '')) position += 1;
        if (position >= text.length) return numbers;
        NUMBER.lastIndex = position;
        const match = NUMBER.exec(text);
        if (!match) return null;
        numbers.push(Number(match[0]));
        position = NUMBER.lastIndex;
    }
};

/**
 * Checks a single number, as in `cx` or `width`.
 * @param text - The value
 * @param min - The smallest value allowed, if any
 * @param max - The largest value allowed, if any
 * @returns The number written short, or an error
 */
export const checkNumber = (text: string, min = -Infinity, max = Infinity): ValueResult => {
    const numbers = readNumberList(text.trim());
    const value = numbers?.[0];
    if (!numbers || numbers.length !== 1 || value === undefined) return { ok: false, error: `"${text}" is not a plain number.` };
    if (value < min || value > max) return { ok: false, error: `${text} is outside ${min} to ${max}.` };
    return { ok: true, value: formatNumber(value) };
};

/**
 * Checks a colour: `none` or one of the palette's.
 * @param text - The value of `fill` or `stroke`
 * @returns The colour in upper case, or an error naming the palette
 */
export const checkColor = (text: string): ValueResult => {
    const value = text.trim();
    if (value.toLowerCase().includes('url(')) return { ok: false, error: 'url() references (gradients, patterns) are not allowed: use flat palette colours.' };
    if (value === 'none') return { ok: true, value };
    const upper = value.toUpperCase();
    if (DISH_IMAGE_COLORS.has(upper)) return { ok: true, value: upper };
    return { ok: false, error: `The colour ${value} is not in the palette. Use one of: ${[...DISH_IMAGE_COLORS].join(' ')} or none.` };
};

// How many numbers each path command takes per repetition.
const PATH_ARGUMENTS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

/**
 * Checks path data: commands with the right number of plain numbers each,
 * starting with a move. Rewritten with single spaces and short numbers.
 * @param text - The value of `d`
 * @returns The path data rewritten, or an error
 */
export const checkPathData = (text: string): ValueResult => {
    const parts: string[] = [];
    let command: string | null = null;
    let pending: number[] = [];
    let position = 0;

    const finishCommand = (): string | null => {
        if (command === null) return null;
        const count = PATH_ARGUMENTS[command.toUpperCase()] ?? 0;
        if (count === 0 ? pending.length > 0 : pending.length === 0 || pending.length % count !== 0) {
            return `The path command ${command} needs ${count === 0 ? 'no numbers' : `numbers in groups of ${count}`}, it has ${pending.length}.`;
        }
        parts.push(command, ...pending.map(formatNumber));
        pending = [];
        return null;
    };

    while (position < text.length) {
        const character = text[position] ?? '';
        if (/[\s,]/.test(character)) {
            position += 1;
        } else if (/[A-Za-z]/.test(character)) {
            if (!(character.toUpperCase() in PATH_ARGUMENTS)) return { ok: false, error: `"${character}" is not a path command.` };
            if (command === null && character.toUpperCase() !== 'M') return { ok: false, error: 'A path must start with M or m.' };
            const error = finishCommand();
            if (error) return { ok: false, error };
            command = character;
            position += 1;
        } else {
            NUMBER.lastIndex = position;
            const match = NUMBER.exec(text);
            if (!match || command === null) return { ok: false, error: `The path data "${text.slice(position, position + 12)}" cannot be read.` };
            pending.push(Number(match[0]));
            position = NUMBER.lastIndex;
        }
    }
    if (command === null) return { ok: false, error: 'A path needs data in d.' };
    const error = finishCommand();
    return error ? { ok: false, error } : { ok: true, value: parts.join(' ') };
};

/**
 * Checks the points of a polyline or polygon: pairs of numbers, at least two.
 * @param text - The value of `points`
 * @returns The points as `x,y x,y`, or an error
 */
export const checkPoints = (text: string): ValueResult => {
    const numbers = readNumberList(text.trim());
    if (!numbers || numbers.length < 4 || numbers.length % 2 !== 0) return { ok: false, error: 'points needs at least two x,y pairs of plain numbers.' };
    const pairs: string[] = [];
    for (let index = 0; index < numbers.length; index += 2) {
        pairs.push(`${formatNumber(numbers[index] ?? 0)},${formatNumber(numbers[index + 1] ?? 0)}`);
    }
    return { ok: true, value: pairs.join(' ') };
};

// How many numbers each transform may take.
const TRANSFORM_ARGUMENTS: Record<string, readonly number[]> = { translate: [1, 2], rotate: [1, 3], scale: [1, 2] };

/**
 * Checks a transform: only translate, rotate and scale, with plain numbers.
 * @param text - The value of `transform`
 * @returns The transform rewritten, or an error
 */
export const checkTransform = (text: string): ValueResult => {
    const steps: string[] = [];
    const step = /\s*([a-zA-Z]+)\s*\(([^()]*)\)\s*,?/y;
    let position = 0;
    while (position < text.length) {
        if (text.slice(position).trim() === '') break;
        step.lastIndex = position;
        const match = step.exec(text);
        if (!match) return { ok: false, error: `The transform "${text}" cannot be read.` };
        const name = match[1] ?? '';
        const allowedCounts = TRANSFORM_ARGUMENTS[name];
        if (!allowedCounts) return { ok: false, error: `The transform ${name}() is not allowed: use translate, rotate or scale.` };
        const numbers = readNumberList((match[2] ?? '').trim());
        if (!numbers || !allowedCounts.includes(numbers.length)) return { ok: false, error: `${name}() takes ${allowedCounts.join(' or ')} plain numbers.` };
        steps.push(`${name}(${numbers.map(formatNumber).join(' ')})`);
        position = step.lastIndex;
    }
    if (steps.length === 0) return { ok: false, error: 'transform is empty.' };
    return { ok: true, value: steps.join(' ') };
};
