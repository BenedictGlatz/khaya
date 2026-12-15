import { useCallback, useMemo, useState } from 'react';
import {
    loadAllIngredients,
    loadAllDishes,
    getRawMealPlansForRange,
    bulkUpdateIngredientStock,
    loadSectionNames,
    moveSection,
} from '@core/storage';
import type { SectionNames } from '@core/storage/types';
import { createLogger } from '@core/logger';
import {
    CART_DAYS_AHEAD,
    buildShoppingItems,
    formatDateRange,
    getUpcomingDates,
    groupBySection,
    stockAfterPurchase,
} from '../shoppingList';
import type { ShoppingItem, ShoppingSection } from '../shoppingList';

const logger = createLogger('useShoppingCart');

/** Everything the cart screen shows and can do. */
export interface ShoppingCart {
    loading: boolean;
    /** The planned range, e.g. `7.3. – 13.3.`; empty before the first load. */
    dateRange: string;
    items: ShoppingItem[];
    sections: ShoppingSection[];
    /** Items with packages to buy. */
    buyableItems: ShoppingItem[];
    /** Items the stock already covers. */
    inStockCount: number;
    /** Buyable items the user has ticked. */
    checkedItems: ShoppingItem[];
    totalCheckedCost: number;
    allBuyableChecked: boolean;
    isChecked: (id: number) => boolean;
    toggleChecked: (id: number) => void;
    toggleAllChecked: () => void;
    /** Reloads the plan, the dishes and the stock and clears the ticks. */
    reload: () => Promise<void>;
    /** Adds the ticked packages to the stock and reloads; false if saving failed. */
    purchaseChecked: () => Promise<boolean>;
    /** Moves a store section to where another one is now, keeping the ticks; false if saving failed. */
    moveSectionTo: (sectionKey: string, targetKey: string) => Promise<boolean>;
}

/**
 * The state of the shopping cart: the list for the coming days, the ticked
 * items, and buying them. The screen calls `reload()` whenever it gains focus.
 * @returns The cart state and its actions
 */
export const useShoppingCart = (): ShoppingCart => {
    const [items, setItems] = useState<ShoppingItem[]>([]);
    const [sectionNames, setSectionNames] = useState<SectionNames>({});
    const [checkedIds, setCheckedIds] = useState<Set<number>>(new Set());
    const [dateRange, setDateRange] = useState('');
    const [loading, setLoading] = useState(true);

    // Loads the list. A reload on showing the screen starts without ticks; one
    // after moving a section keeps them, as the same items are still to buy.
    const load = useCallback(async (keepTicks: boolean): Promise<void> => {
        if (!keepTicks) setLoading(true);
        try {
            const dates = getUpcomingDates(new Date(), CART_DAYS_AHEAD);
            setDateRange(formatDateRange(dates));

            const [plannedDishes, dishes, ingredients, names] = await Promise.all([
                getRawMealPlansForRange(dates[0] ?? '', dates[dates.length - 1] ?? ''),
                loadAllDishes(),
                loadAllIngredients(),
                loadSectionNames(),
            ]);
            setSectionNames(names);
            setItems(buildShoppingItems(plannedDishes, dishes, ingredients));
            if (!keepTicks) setCheckedIds(new Set());
        } catch (error) {
            logger.error('Cart load error:', error);
        } finally {
            setLoading(false);
        }
    }, []);
    const reload = useCallback(() => load(false), [load]);

    const sections = useMemo(() => groupBySection(items, sectionNames), [items, sectionNames]);
    const buyableItems = items.filter(item => item.packagesToBuy > 0);
    const checkedItems = buyableItems.filter(item => checkedIds.has(item.id));
    const allBuyableChecked = buyableItems.length > 0 && checkedItems.length === buyableItems.length;

    let totalCheckedCost = 0;
    for (const item of checkedItems) {
        totalCheckedCost += item.estimatedCost;
    }

    const toggleChecked = (id: number): void => {
        setCheckedIds(previous => {
            const next = new Set(previous);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    const toggleAllChecked = (): void => {
        setCheckedIds(allBuyableChecked ? new Set() : new Set(buyableItems.map(item => item.id)));
    };

    const purchaseChecked = async (): Promise<boolean> => {
        const saved = await bulkUpdateIngredientStock(stockAfterPurchase(checkedItems));
        if (saved) {
            await reload();
        }
        return saved;
    };

    // The target's place among all sections, not only those on the list: moving a
    // section there puts it before the target when moving up and after it when moving down.
    const moveSectionTo = async (sectionKey: string, targetKey: string): Promise<boolean> => {
        const allKeys = Object.keys(sectionNames).sort((a, b) => Number(a) - Number(b));
        const moved = await moveSection(sectionKey, allKeys.indexOf(targetKey));
        if (!moved) return false;
        await load(true);
        return true;
    };

    return {
        loading,
        dateRange,
        items,
        sections,
        buyableItems,
        inStockCount: items.length - buyableItems.length,
        checkedItems,
        totalCheckedCost,
        allBuyableChecked,
        isChecked: id => checkedIds.has(id),
        toggleChecked,
        toggleAllChecked,
        reload,
        purchaseChecked,
        moveSectionTo,
    };
};
