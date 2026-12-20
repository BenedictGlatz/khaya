/**
 * A number with its sign, in the user's language: "+0.25", "−0.40", "0.00".
 * The minus is the typographic one, which lines up with the plus.
 * @param value - The number
 * @param language - The language to format it in, e.g. 'de'
 * @param decimals - How many decimals to show
 * @returns The formatted number
 */
export const formatSigned = (value: number, language: string, decimals = 2): string => {
    const text = Math.abs(value).toLocaleString(language, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    // A value that rounds to zero shows no sign.
    if (Number(Math.abs(value).toFixed(decimals)) === 0) return text;
    return value > 0 ? `+${text}` : `−${text}`;
};
