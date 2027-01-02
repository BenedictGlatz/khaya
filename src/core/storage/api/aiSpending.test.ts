import AsyncStorage from '@react-native-async-storage/async-storage';
import { NO_AI_SPENDING, clearAiSpending, loadAiSpending, onAiSpendingChange, updateAiSpending } from './aiSpending';
import type { AiSpending } from './aiSpending';
import { clearAllData } from './maintenance';

jest.mock('../database', () => ({ initDatabase: jest.fn(async () => true), clearAllDataFromDB: jest.fn(async () => true) }));

const SPENT: AiSpending = { limit: 2, month: '2027-01', dollars: 0.5, hasUnpriced: true, hasWarned: true };

describe('aiSpending (#613)', () => {
    beforeEach(() => AsyncStorage.clear());

    it('is empty at first, kept, and gone after clearing', async () => {
        expect(await loadAiSpending()).toEqual(NO_AI_SPENDING);
        expect(await updateAiSpending(() => SPENT)).toEqual(SPENT);
        expect(await loadAiSpending()).toEqual(SPENT);
        expect(await clearAiSpending()).toBe(true);
        expect(await loadAiSpending()).toEqual(NO_AI_SPENDING);
    });

    it('goes with all data', async () => {
        await updateAiSpending(() => SPENT);
        expect(await clearAllData()).toBe(true);
        expect(await AsyncStorage.getAllKeys()).toEqual([]);
    });

    it('lies outside the keys the sync and a backup carry', async () => {
        await updateAiSpending(() => SPENT);
        expect(await AsyncStorage.getAllKeys()).toEqual(['@app_ai_spending']);
    });

    it('loses no change when two come at once', async () => {
        await Promise.all([
            updateAiSpending(spending => ({ ...spending, dollars: spending.dollars + 1 })),
            updateAiSpending(spending => ({ ...spending, limit: 3 })),
            updateAiSpending(spending => ({ ...spending, dollars: spending.dollars + 1 })),
        ]);
        expect(await loadAiSpending()).toMatchObject({ dollars: 2, limit: 3 });
    });

    it('tells who listens', async () => {
        const listener = jest.fn();
        const stop = onAiSpendingChange(listener);
        await updateAiSpending(() => SPENT);
        expect(listener).toHaveBeenLastCalledWith(SPENT);
        await clearAiSpending();
        expect(listener).toHaveBeenLastCalledWith(NO_AI_SPENDING);
        stop();
        await updateAiSpending(() => SPENT);
        expect(listener).toHaveBeenCalledTimes(2);
    });

    it('survives what is unreadable', async () => {
        await AsyncStorage.setItem('@app_ai_spending', '{broken');
        expect(await loadAiSpending()).toEqual(NO_AI_SPENDING);
        await AsyncStorage.setItem('@app_ai_spending', JSON.stringify({ limit: -1, month: 7, dollars: 'much' }));
        expect(await loadAiSpending()).toEqual(NO_AI_SPENDING);
    });
});
