/** A colour's red, green and blue, 0–255 each. */
interface Rgb {
    red: number;
    green: number;
    blue: number;
}

const HEX_SHORT = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i;
const HEX_LONG = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;
const RGB_FUNCTION = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i;

// A colour written as #rgb, #rrggbb, rgb(…) or rgba(…); null for anything else.
const parseColor = (color: string): Rgb | null => {
    const short = HEX_SHORT.exec(color.trim());
    if (short) {
        const [red, green, blue] = [short[1], short[2], short[3]].map(digit => parseInt(`${digit}${digit}`, 16));
        return { red: red ?? 0, green: green ?? 0, blue: blue ?? 0 };
    }
    const long = HEX_LONG.exec(color.trim()) ?? RGB_FUNCTION.exec(color.trim());
    if (!long) return null;
    const base = long[0].startsWith('#') ? 16 : 10;
    const [red, green, blue] = [long[1], long[2], long[3]].map(part => (base === 16 ? parseInt(part ?? '0', 16) : Number(part)));
    return { red: red ?? 0, green: green ?? 0, blue: blue ?? 0 };
};

const toHex = (value: number): string => Math.round(Math.min(255, Math.max(0, value))).toString(16).padStart(2, '0');

/**
 * A colour between two others, as an opaque '#rrggbb': the strip under the
 * status bar blends from one page's tint to the next during a swipe.
 * @param from - The colour at 0
 * @param to - The colour at 1
 * @param share - How far towards `to`, from 0 to 1
 * @returns The blend; with a colour it cannot read, the nearer of the two as given
 */
export const mixColors = (from: string, to: string, share: number): string => {
    const amount = Math.min(1, Math.max(0, share));
    const start = parseColor(from);
    const end = parseColor(to);
    if (!start || !end) return amount < 0.5 ? from : to;
    const blend = (a: number, b: number): number => a + (b - a) * amount;
    return `#${toHex(blend(start.red, end.red))}${toHex(blend(start.green, end.green))}${toHex(blend(start.blue, end.blue))}`;
};
