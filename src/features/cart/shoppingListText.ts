/**
 * The shopping list as plain text, for sending to someone or pasting into a
 * notes app. Free of React; the screen passes in the translated words.
 */
import type { ShoppingSection } from '@core/calculations';

/**
 * Writes what is left to buy as text: a heading, then each store section with
 * one line per item (`- Rice: 2 × 1000 g`). Items the stock already covers
 * are left out, and so are sections with nothing left to buy.
 * @param heading - The first line, e.g. the screen title and date range
 * @param sections - The shopping list grouped by store section
 * @param sectionTitle - Turns a section into its title as the screen shows it
 * @returns The text, or just the heading when there is nothing to buy
 */
export const shoppingListText = (
    heading: string,
    sections: readonly ShoppingSection[],
    sectionTitle: (section: ShoppingSection) => string,
): string => {
    const blocks: string[] = [heading];
    for (const section of sections) {
        const lines: string[] = [];
        for (const item of section.items) {
            if (item.packagesToBuy > 0) {
                lines.push(`- ${item.name}: ${item.packagesToBuy} × ${item.gramsPerPackage} g`);
            }
        }
        if (lines.length > 0) {
            blocks.push([sectionTitle(section), ...lines].join('\n'));
        }
    }
    return blocks.join('\n\n');
};
