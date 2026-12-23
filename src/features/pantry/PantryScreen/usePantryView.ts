import { useCallback, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import { loadUserProfile } from '@core/storage';
import { normalizeProfileSettings } from '@core/calculations';
import { toWeekStartDay } from '@core/utils/dates';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { useToday } from '@shared/useToday';
import { pantryViewOn, readPantryChoice } from '../pantryView';
import type { PantryChoice, PantryView } from '../pantryView';

const logger = createLogger('usePantryView');

// On this device only: the phone in the shop and the laptop at home may show different views.
const STORAGE_KEY = '@app_pantry_view';

/** What {@link usePantryView} gives the pantry. */
export interface PantryViewState {
    view: PantryView;
    selectView: (view: PantryView) => void;
}

/**
 * The view the pantry shows: the one chosen last on this device, and the list on the shopping day.
 * @returns The view, and how to choose another
 */
export const usePantryView = (): PantryViewState => {
    const today = useToday();
    const [choice, setChoice] = useState<PantryChoice | null>(null);
    const [shoppingDay, setShoppingDay] = useState<number | null>(null);

    useLoadWhenShown(useCallback(() => {
        const load = async (): Promise<void> => {
            const [stored, profile] = await Promise.all([AsyncStorage.getItem(STORAGE_KEY), loadUserProfile()]);
            setChoice(readPantryChoice(stored));
            setShoppingDay(toWeekStartDay(normalizeProfileSettings(profile?.settings).weekStartDay));
        };
        load().catch((error: unknown) => logger.error('The pantry\'s view could not be loaded:', error));
    }, []));

    const selectView = (view: PantryView): void => {
        const chosen: PantryChoice = { view, on: today };
        setChoice(chosen);
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(chosen))
            .catch((error: unknown) => logger.error('The pantry\'s view could not be saved:', error));
    };

    return { view: pantryViewOn(choice, today, shoppingDay), selectView };
};
