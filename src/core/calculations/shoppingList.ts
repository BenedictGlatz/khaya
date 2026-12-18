/**
 * The cart's arithmetic, free of React: which ingredients the planned meals of
 * the coming days need, how many packages that is after the stock, what it
 * costs, and how the list is grouped by store section. In `@core` so that the
 * MCP server works the list out for Claude exactly as the cart does (#220).
 */
import { plannedMealShoppingLines } from './plannedMeal';
import type { Dish, Ingredient, ISODate, PlannedDishUse, SectionNames, StockUpdate } from '@core/storage/types';
import { toLocalISODate } from '@core/utils/dates';

/** How many days ahead, today included, the cart plans for. */
export const CART_DAYS_AHEAD = 7;

/** One line of the shopping list: an ingredient and how much of it to buy. */
export interface ShoppingItem {
    id: number;
    name: string;
    /** Grams the planned meals use in total. */
    totalGrams: number;
    gramsInStock: number;
    /** Grams still missing after the stock is used. */
    neededGrams: number;
    gramsPerPackage: number;
    /** Whole packages to buy to cover `neededGrams`; 0 when the stock suffices. */
    packagesToBuy: number;
    estimatedCost: number;
    storeSection: string | null;
    pricePerPackage: number;
}

/** Items of one store section, or of no section (`key` is `'other'` then). */
export interface ShoppingSection {
    key: string;
    /** The section's own name, if the user gave it one. */
    customName: string | null;
    items: ShoppingItem[];
}

/** The key of the group holding items without a store section. */
export const UNSECTIONED_KEY = 'other';

/**
 * The calendar dates of `count` days starting with `start`.
 * @param start - The first day
 * @param count - Number of days
 * @returns The dates, in order
 */
export const getUpcomingDates = (start: Date, count: number): ISODate[] => {
    const dates: ISODate[] = [];
    for (let offset = 0; offset < count; offset++) {
        const day = new Date(start);
        day.setDate(start.getDate() + offset);
        dates.push(toLocalISODate(day));
    }
    return dates;
};

// '2026-03-07' -> '7.3.'
const formatShortDate = (isoDate: ISODate): string => {
    const [, month = '', day = ''] = isoDate.split('-');
    return `${parseInt(day, 10)}.${parseInt(month, 10)}.`;
};

/**
 * Formats the first and last date of a range as `7.3. – 13.3.`.
 * @param dates - The dates of the range, in order
 * @returns The range, or an empty string for no dates
 */
export const formatDateRange = (dates: readonly ISODate[]): string => {
    const first = dates[0];
    const last = dates[dates.length - 1];
    if (first === undefined || last === undefined) {
        return '';
    }
    return `${formatShortDate(first)} – ${formatShortDate(last)}`;
};

/**
 * Builds the shopping list from the dishes planned in a date range.
 *
 * Each planned dish contributes its planned portions (ADR 0022). Grams are summed per
 * ingredient, the stock is subtracted, and what is missing is rounded up to
 * whole packages. Ingredients that are deleted, or dishes that are, are skipped.
 * A tuned dish counts with its tuned amounts (ADR 0019).
 * @param plannedDishes - One item per planned dish, with its tuning; a dish planned twice appears twice
 * @param dishes - All dishes
 * @param ingredients - All ingredients
 * @returns One item per ingredient used, in order of first use
 */
export const buildShoppingItems = (
    plannedDishes: readonly PlannedDishUse[],
    dishes: readonly Dish[],
    ingredients: readonly Ingredient[],
): ShoppingItem[] => {
    // Total grams per ingredient id, over every planned dish.
    const gramsByIngredient = new Map<number, number>();
    for (const planned of plannedDishes) {
        const dish = dishes.find(candidate => candidate.id === planned.dishId);
        if (!dish) continue;
        for (const { ingredientId, grams } of plannedMealShoppingLines(planned, dish)) {
            gramsByIngredient.set(ingredientId, (gramsByIngredient.get(ingredientId) ?? 0) + grams);
        }
    }

    const items: ShoppingItem[] = [];
    for (const [ingredientId, totalGrams] of gramsByIngredient) {
        const ingredient = ingredients.find(candidate => candidate.id === ingredientId);
        if (!ingredient) continue;

        const gramsInStock = ingredient.gramsInStock || 0;
        const pricePerPackage = ingredient.pricePerPackage || 0;
        const neededGrams = Math.max(0, totalGrams - gramsInStock);
        const packagesToBuy = neededGrams > 0 ? Math.ceil(neededGrams / ingredient.gramsPerPackage) : 0;

        items.push({
            id: ingredient.id,
            name: ingredient.name,
            totalGrams,
            gramsInStock,
            neededGrams,
            gramsPerPackage: ingredient.gramsPerPackage,
            packagesToBuy,
            estimatedCost: packagesToBuy * pricePerPackage,
            storeSection: ingredient.storeSection || null,
            pricePerPackage,
        });
    }
    return items;
};

/**
 * Groups shopping items by store section: numbered sections in numeric order,
 * then one group for items without a section.
 * @param items - The shopping list
 * @param sectionNames - Names the user gave to sections, by section key
 * @returns The groups, empty ones left out
 */
export const groupBySection = (items: readonly ShoppingItem[], sectionNames: SectionNames): ShoppingSection[] => {
    const itemsBySection = new Map<string, ShoppingItem[]>();
    const unsectioned: ShoppingItem[] = [];

    for (const item of items) {
        if (item.storeSection) {
            const sectionItems = itemsBySection.get(item.storeSection) ?? [];
            sectionItems.push(item);
            itemsBySection.set(item.storeSection, sectionItems);
        } else {
            unsectioned.push(item);
        }
    }

    const sortedKeys = [...itemsBySection.keys()].sort((a, b) => Number(a) - Number(b));
    const sections: ShoppingSection[] = sortedKeys.map(key => ({
        key,
        customName: sectionNames[key] || null,
        items: itemsBySection.get(key) ?? [],
    }));

    if (unsectioned.length > 0) {
        sections.push({ key: UNSECTIONED_KEY, customName: null, items: unsectioned });
    }
    return sections;
};

/**
 * The stock levels after buying the given items: each gains the packages bought.
 * @param boughtItems - The items the user marked as bought
 * @returns One stock update per item
 */
export const stockAfterPurchase = (boughtItems: readonly ShoppingItem[]): StockUpdate[] =>
    boughtItems.map(item => ({
        id: item.id,
        gramsInStock: item.gramsInStock + item.packagesToBuy * item.gramsPerPackage,
    }));
