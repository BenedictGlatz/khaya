// Which of its two views the pantry shows. Pure, so it is tested without React.
import type { ISODate } from '@core/storage/types';
import { fromLocalISODate } from '@core/utils/dates';

/** The views of the pantry: what is there, and what is to buy. */
export type PantryView = 'ingredients' | 'shopping';

/** What the user chose last, and on which day. */
export interface PantryChoice {
    view: PantryView;
    on: ISODate;
}

/** What the pantry gives each of its views. */
export interface PantryViewProps {
    /** Whether this view is the one on display; the other one is kept, hidden. */
    isShown?: boolean;
    /** Called when the user switches to a view. */
    onSelectView: (view: PantryView) => void;
}

/**
 * The view to show: the one chosen last, but on the shopping day the list, until another one is
 * chosen that day.
 * @param choice - What was chosen last, or null when nothing ever was
 * @param today - Today
 * @param shoppingDay - The weekday the user goes shopping, 0 = Sunday, or null while it is not known
 * @returns The view
 */
export const pantryViewOn = (choice: PantryChoice | null, today: ISODate, shoppingDay: number | null): PantryView => {
    const isShoppingDay = fromLocalISODate(today).getDay() === shoppingDay;
    if (isShoppingDay && choice?.on !== today) return 'shopping';
    return choice?.view ?? 'ingredients';
};

/**
 * Reads a stored choice; anything it does not know counts as none.
 * @param stored - The text from the device's storage
 * @returns The choice, or null
 */
export const readPantryChoice = (stored: string | null): PantryChoice | null => {
    if (!stored) return null;
    try {
        const { view, on } = JSON.parse(stored) as Partial<Record<keyof PantryChoice, unknown>>;
        return (view === 'ingredients' || view === 'shopping') && typeof on === 'string' ? { view, on } : null;
    } catch {
        return null;
    }
};
