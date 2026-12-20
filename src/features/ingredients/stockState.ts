// How full each ingredient's stock is, and the ingredient list by store
// section, for the ingredients page (#243). Pure, no React.
import type { Ingredient, SectionNames } from '@core/storage/types';

/** How an ingredient's stock stands: enough, less than one package, or none. */
export type StockStatus = 'ok' | 'low' | 'empty';

// The stock bar has a piece per package, one more than the stock fills, at
// least two and at most this many.
const MIN_PIECES = 2;
const MAX_PIECES = 6;

/** The group of ingredients without a store section. */
export const NO_SECTION = 'none';

/** One store section of the ingredient list. */
export interface IngredientSection {
    /** The section's number, or {@link NO_SECTION}. */
    key: string;
    /** The section's own name, if the user gave it one. */
    name: string | null;
    ingredients: Ingredient[];
}

/**
 * How an ingredient's stock stands. Low means less than one package is left.
 * @param ingredient - The ingredient, with its stock and package size
 * @returns Its stock status
 */
export const stockStatus = (ingredient: Pick<Ingredient, 'gramsInStock' | 'gramsPerPackage'>): StockStatus => {
    if (ingredient.gramsInStock <= 0) return 'empty';
    if (ingredient.gramsPerPackage > 0 && ingredient.gramsInStock < ingredient.gramsPerPackage) return 'low';
    return 'ok';
};

/**
 * The pieces of the stock bar: one per package, each filled from 0 to 1, with
 * one piece more than the stock reaches so there is always room to fill.
 * @param gramsInStock - Grams in stock
 * @param gramsPerPackage - Grams in one package
 * @returns How full each piece is, from 0 to 1
 */
export const stockPieces = (gramsInStock: number, gramsPerPackage: number): number[] => {
    const packages = gramsPerPackage > 0 ? Math.max(0, gramsInStock) / gramsPerPackage : 0;
    const count = Math.min(MAX_PIECES, Math.max(MIN_PIECES, Math.ceil(packages) + 1));
    const pieces: number[] = [];
    for (let index = 0; index < count; index += 1) {
        pieces.push(Math.min(1, Math.max(0, packages - index)));
    }
    return pieces;
};

/**
 * The ingredients by store section, in the store's order (by number), those
 * without a section last. Each section keeps the ingredients' order.
 * @param ingredients - The ingredients to group
 * @param names - The sections' own names, by number
 * @returns The non-empty sections
 */
export const groupIngredientsBySection = (ingredients: readonly Ingredient[], names: SectionNames): IngredientSection[] => {
    const byKey = new Map<string, Ingredient[]>();
    for (const ingredient of ingredients) {
        const key = ingredient.storeSection ?? NO_SECTION;
        byKey.set(key, [...(byKey.get(key) ?? []), ingredient]);
    }
    const numbered = [...byKey.keys()].filter(key => key !== NO_SECTION).sort((a, b) => Number(a) - Number(b));
    const sections: IngredientSection[] = numbered.map(key => ({ key, name: names[key] ?? null, ingredients: byKey.get(key) ?? [] }));
    const unsectioned = byKey.get(NO_SECTION);
    if (unsectioned) sections.push({ key: NO_SECTION, name: null, ingredients: unsectioned });
    return sections;
};
