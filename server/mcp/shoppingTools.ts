/**
 * get_shopping_list: what to buy for the planned meals of the coming days,
 * worked out with the cart's own arithmetic (#220): grams per ingredient from
 * the planned dishes (tuned ones with their tuned amounts), minus the stock,
 * rounded up to whole packages, priced, and grouped by store section in the
 * store's order. One-off meals have no ingredients and add nothing.
 */
import { CART_DAYS_AHEAD, buildShoppingItems, groupBySection, isTuned, UNSECTIONED_KEY } from '@core/calculations';
import type { PlannedDishUse } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { loadDishes, loadIngredients, slotEntries } from './readTools';
import { loadSectionNames } from './sectionTools';
import { numberArgument, optionalDateArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { DATA_KEYS, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

/** The most days one shopping list covers. */
export const MAX_SHOPPING_DAYS = 28;

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

// Cents, to keep prices free of floating-point tails.
const roundPrice = (euros: number): number => Math.round(euros * 100) / 100;

/**
 * Every planned dish of the stored days, with its tuning; a dish planned twice appears twice.
 * @param days - Date → the stored day (slot → entries)
 * @returns The planned dishes, one-off meals left out
 */
const plannedDishUses = (days: Map<string, unknown>): PlannedDishUse[] => {
    const planned: PlannedDishUse[] = [];
    for (const day of days.values()) {
        if (!isObject(day)) continue;
        for (const slot of Object.values(day)) {
            for (const entry of slotEntries(slot)) {
                if (typeof entry.dishId !== 'number' || entry.oneOff) continue;
                const tuning = entry.tuning as PlannedDishUse['tuning'];
                planned.push(isTuned(tuning) ? { dishId: entry.dishId, tuning } : { dishId: entry.dishId });
            }
        }
    }
    return planned;
};

/**
 * get_shopping_list: the shopping list of a range of days, as the cart shows it.
 * @param context - Who is asking
 * @param args - Optional `from` (YYYY-MM-DD, default the user's today if given as `today`, else the server's) and `days`
 * @returns The range, the sections with what to buy, the total, and what the stock already covers
 */
export const getShoppingList = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const today = optionalDateArgument(args, 'today') ?? toLocalISODate(new Date(context.now()));
    const from = optionalDateArgument(args, 'from') ?? today;
    const days = numberArgument(args, 'days', { min: 1, max: MAX_SHOPPING_DAYS, fallback: CART_DAYS_AHEAD });
    const to = toLocalISODate(addDays(fromLocalISODate(from), Math.floor(days) - 1));

    const [plans, dishes, ingredients, sectionNames] = await Promise.all([
        readParts(context, DATA_KEYS.mealPlans, { from, to }),
        loadDishes(context),
        loadIngredients(context),
        loadSectionNames(context),
    ]);
    const items = buildShoppingItems(plannedDishUses(plans), dishes, ingredients);
    const toBuy = items.filter(item => item.packagesToBuy > 0);

    let totalCost = 0;
    for (const item of toBuy) totalCost += item.estimatedCost;

    return {
        from,
        to,
        sections: groupBySection(toBuy, sectionNames).map(section => ({
            section: section.key === UNSECTIONED_KEY ? null : Number(section.key),
            name: section.customName,
            items: section.items.map(item => ({
                ingredientId: item.id,
                name: item.name,
                packages: item.packagesToBuy,
                gramsPerPackage: item.gramsPerPackage,
                gramsNeeded: Math.round(item.neededGrams),
                gramsPlanned: Math.round(item.totalGrams),
                gramsInStock: item.gramsInStock,
                cost: roundPrice(item.estimatedCost),
            })),
        })),
        totalCost: roundPrice(totalCost),
        coveredByStock: items.filter(item => item.packagesToBuy === 0).map(item => item.name),
    };
};
