/**
 * Matching a typed search against names, the way people expect: case and
 * accents do not matter, and every word typed must appear somewhere.
 */

// Lower case without accents: "Äpfel" becomes "apfel", "Crème" becomes "creme".
const simplify = (text: string): string =>
    text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * Whether a name matches what was typed into a search field.
 * @param name - The name to test, e.g. an ingredient's
 * @param query - What the user typed; empty matches everything
 * @returns True when every word of the query occurs in the name
 */
export const matchesSearch = (name: string, query: string): boolean => {
    const simpleName = simplify(name);
    for (const word of simplify(query).split(/\s+/)) {
        if (word && !simpleName.includes(word)) return false;
    }
    return true;
};
