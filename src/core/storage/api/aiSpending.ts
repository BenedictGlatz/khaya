// What the AI chat cost this month, and the limit the user set (#613). Kept next to the AI's settings, outside the
// app's data keys: the key lies on this device only, so its spending is counted here only, without sync or backup.
import AsyncStorage from '@react-native-async-storage/async-storage';

const AI_SPENDING_KEY = '@app_ai_spending';

/** The spending of one month, and the limit that holds for every month. */
export interface AiSpending {
    /** US dollars a month after which the chameleon says so, or null without a limit. */
    limit: number | null;
    /** The month the rest is about, as '2027-01', or '' before the first turn. */
    month: string;
    /** US dollars, an upper estimate. */
    dollars: number;
    /** Whether there were turns whose price the provider does not tell. They are not in the sum. */
    hasUnpriced: boolean;
    /** Whether the chameleon has said this month that the limit is passed. */
    hasWarned: boolean;
}

/** Nothing spent and no limit. */
export const NO_AI_SPENDING: AiSpending = { limit: null, month: '', dollars: 0, hasUnpriced: false, hasWarned: false };

const listeners = new Set<(spending: AiSpending) => void>();

/**
 * Tells when the spending or its limit changed on this device.
 * @param listener - Called with the new spending
 * @returns A function that stops telling
 */
export const onAiSpendingChange = (listener: (spending: AiSpending) => void): (() => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

const tell = (spending: AiSpending): void => listeners.forEach(listener => listener(spending));

const isAmount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0;

/**
 * Loads what the AI chat cost on this device.
 * @returns The month that was counted last, which may be over, or nothing spent when nothing is stored or readable
 */
export const loadAiSpending = async (): Promise<AiSpending> => {
    try {
        const stored = JSON.parse(await AsyncStorage.getItem(AI_SPENDING_KEY) ?? 'null') as Partial<Record<keyof AiSpending, unknown>> | null;
        return {
            limit: isAmount(stored?.limit) ? stored.limit : null,
            month: typeof stored?.month === 'string' ? stored.month : '',
            dollars: isAmount(stored?.dollars) ? stored.dollars : 0,
            hasUnpriced: stored?.hasUnpriced === true,
            hasWarned: stored?.hasWarned === true,
        };
    } catch {
        return NO_AI_SPENDING;
    }
};

// Changes wait for each other: a turn may end while the user sets the limit, and neither may undo the other.
let lastChange: Promise<unknown> = Promise.resolve();
const inTurn = <Result>(change: () => Promise<Result>): Promise<Result> => {
    const result = lastChange.then(change);
    lastChange = result.catch(() => undefined);
    return result;
};

/**
 * Changes the spending, on this device only.
 * @param change - Makes the new spending from the stored one
 * @returns The new spending, also when it could not be stored
 */
export const updateAiSpending = (change: (spending: AiSpending) => AiSpending): Promise<AiSpending> => inTurn(async () => {
    const next = change(await loadAiSpending());
    try {
        await AsyncStorage.setItem(AI_SPENDING_KEY, JSON.stringify(next));
    } catch {
        // Not stored: the next turn counts on from what was there before.
    }
    tell(next);
    return next;
});

/**
 * Forgets the spending and its limit.
 * @returns True if it is gone
 */
export const clearAiSpending = (): Promise<boolean> => inTurn(async () => {
    try {
        await AsyncStorage.removeItem(AI_SPENDING_KEY);
        tell(NO_AI_SPENDING);
        return true;
    } catch {
        return false;
    }
});
