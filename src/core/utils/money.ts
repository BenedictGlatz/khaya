// Prices in the app are euros. German writes them "1,79 €", English "€1.79".
// Written out by hand rather than through Intl, which not every JavaScript
// engine the app runs on formats currencies with.

const CENTS_DIGITS = 2;

/**
 * A price in euros as the language writes it.
 * @param amount - The price in euros
 * @param language - The app's language, such as 'de' or 'en'
 * @returns The price with two decimals and the euro sign, e.g. "1,79 €" or "€1.79"
 */
export const formatEuro = (amount: number, language: string): string => {
    const fixed = (Number.isFinite(amount) ? amount : 0).toFixed(CENTS_DIGITS);
    if (language.startsWith('de')) return `${fixed.replace('.', ',')} €`;
    return `€${fixed}`;
};
