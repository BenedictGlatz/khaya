import { AppState } from 'react-native';
import {
    getDayNutrition, getMealPlanForDate, loadAllDailyData, loadDayTargets, loadHomeCards, loadTreeRecords, onDayChange, saveDayParts, saveMissedPoints, savePointsOfDay, saveSmokeFreeBonus,
} from '@core/storage';
import type { TreeRecords } from '@core/tree';
import { DEFAULT_HOME_CARDS } from '@core/utils/homeCards';
import { readTodaysScore, refreshDayPoints, startDayPoints } from './dayPoints';

jest.mock('@core/storage', () => ({
    getDayNutrition: jest.fn(), getMealPlanForDate: jest.fn(() => Promise.resolve({})), keepDayTargets: jest.fn(() => Promise.resolve(true)),
    loadActiveSplitId: jest.fn(() => Promise.resolve(null)), loadAllDailyData: jest.fn(), loadAllDishes: jest.fn(() => Promise.resolve([])),
    loadAllIngredients: jest.fn(() => Promise.resolve([])), loadBedtime: jest.fn(() => Promise.resolve(null)), loadDayTargets: jest.fn(),
    loadHomeCards: jest.fn(), loadWaterGoal: jest.fn(() => Promise.resolve(8)), loadBodyWeight: jest.fn(() => Promise.resolve(80)), loadSaunaWeekdays: jest.fn(() => Promise.resolve([])),
    loadStepsGoal: jest.fn(() => Promise.resolve(8000)), loadTrainingSplits: jest.fn(() => Promise.resolve([])), loadTreeRecords: jest.fn(),
    loadUserProfile: jest.fn(() => Promise.resolve(null)), loadWorkouts: jest.fn(() => Promise.resolve([])), onDayChange: jest.fn(() => () => undefined),
    recordPlanVersion: jest.fn(() => Promise.resolve([])), saveDayParts: jest.fn(() => Promise.resolve(true)), saveMissedPoints: jest.fn(() => Promise.resolve(true)), saveSmokeFreeBonus: jest.fn(() => Promise.resolve(true)), savePointsOfDay: jest.fn(() => Promise.resolve(true)),
}));

const NOW = new Date(2026, 11, 17, 18);
const plantedAt = (date: Date): TreeRecords => ({ plantings: { phone: { seed: 'moon', plantedAt: date.toISOString() } }, waterings: {}, points: {} });
const targets = { calories: 2000, protein: 100, carbs: 130, fat: 60, phase: 'maintenance' as const };
const daysSaved = () => jest.mocked(savePointsOfDay).mock.calls.map(([date]) => date);

describe('the points of a day (#564)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        const nothing = { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 };
        jest.mocked(getDayNutrition).mockImplementation(date => Promise.resolve({ date, entries: [], planned: nothing, consumed: nothing }));
        jest.mocked(loadAllDailyData).mockResolvedValue({ '2026-12-17': { steps: 8000 } });
        jest.mocked(loadDayTargets).mockResolvedValue({ '2026-12-15': targets, '2026-12-16': targets, '2026-12-17': targets });
        jest.mocked(loadHomeCards).mockResolvedValue(DEFAULT_HOME_CARDS);
        jest.mocked(loadTreeRecords).mockResolvedValue(plantedAt(new Date(2026, 10, 1)));
    });

    it('keeps today and the two days before, and no older one', async () => {
        const score = (await refreshDayPoints(NOW))['2026-12-17'];
        expect(daysSaved()).toEqual(['2026-12-15', '2026-12-16', '2026-12-17']);
        expect(savePointsOfDay).toHaveBeenLastCalledWith('2026-12-17', score?.total);
    });

    it('counts from the day the seed was planted, and nothing before there is one', async () => {
        jest.mocked(loadTreeRecords).mockResolvedValue(plantedAt(new Date(2026, 11, 17, 9)));
        await refreshDayPoints(NOW);
        expect(daysSaved()).toEqual(['2026-12-17']);
        jest.mocked(savePointsOfDay).mockClear();
        jest.mocked(loadTreeRecords).mockResolvedValue({ plantings: {}, waterings: {}, points: {} });
        expect(await refreshDayPoints(NOW)).toEqual({});
        expect(savePointsOfDay).not.toHaveBeenCalled();
    });

    it('keeps where the points come from, and only once', async () => {
        await refreshDayPoints(NOW);
        const today = jest.mocked(saveDayParts).mock.calls.at(-1);
        expect(today?.[0]).toBe('2026-12-17');
        expect(Object.keys(today?.[1] ?? {})).toEqual(expect.arrayContaining(['steps', 'food', 'contacts']));
        jest.mocked(saveDayParts).mockClear();
        jest.mocked(loadAllDailyData).mockResolvedValue({ '2026-12-17': { steps: 8000, scoreParts: today?.[1] } });
        await refreshDayPoints(NOW);
        expect(jest.mocked(saveDayParts).mock.calls.map(([date]) => date)).not.toContain('2026-12-17');
    });

    it('reads today in full without keeping anything (#623)', async () => {
        const today = await readTodaysScore(NOW);
        const kept = (await refreshDayPoints(NOW))['2026-12-17'];
        expect(today?.score).toEqual(kept);
        expect(today?.input.movement.steps.steps).toBe(8000);
        jest.clearAllMocks();
        jest.mocked(loadDayTargets).mockResolvedValue({});
        expect(await readTodaysScore(NOW)).toBeNull();
        expect(savePointsOfDay).not.toHaveBeenCalled();
    });

    it('leaves out a day without targets', async () => {
        jest.mocked(loadDayTargets).mockResolvedValue({ '2026-12-17': targets });
        await refreshDayPoints(NOW);
        expect(daysSaved()).toEqual(['2026-12-17']);
        expect(getMealPlanForDate).toHaveBeenCalledTimes(1);
    });

    it('keeps what a day with smoking would have given, once, and takes it away again', async () => {
        jest.mocked(loadAllDailyData).mockResolvedValue({ '2026-12-17': { steps: 8000, smokeFree: false } });
        const score = (await refreshDayPoints(NOW))['2026-12-17'];
        expect(savePointsOfDay).toHaveBeenLastCalledWith('2026-12-17', 0);
        expect(saveMissedPoints).toHaveBeenCalledWith('2026-12-17', score?.earned);
        jest.mocked(loadAllDailyData).mockResolvedValue({ '2026-12-17': { steps: 8000, smokeFree: false, missedPoints: score?.earned } });
        await refreshDayPoints(NOW);
        expect(saveMissedPoints).toHaveBeenCalledTimes(1);
        jest.mocked(loadAllDailyData).mockResolvedValue({ '2026-12-17': { steps: 8000, missedPoints: score?.earned } });
        await refreshDayPoints(NOW);
        expect(saveMissedPoints).toHaveBeenLastCalledWith('2026-12-17', null);
    });

    it('gives the bonus after a smoke-free month once (#568)', async () => {
        const smoked = Object.fromEntries(Array.from({ length: 8 }, (_unused, back) => [`2026-11-${String(10 - back).padStart(2, '0')}`, { smokeFree: false, missedPoints: 50 }]));
        jest.mocked(loadAllDailyData).mockResolvedValue(smoked);
        await refreshDayPoints(NOW);
        expect(saveSmokeFreeBonus).toHaveBeenCalledWith(400);
        jest.mocked(saveSmokeFreeBonus).mockClear();
        jest.mocked(loadTreeRecords).mockResolvedValue({ ...plantedAt(new Date(2026, 10, 1)), points: { smokeFree: 400 } });
        await refreshDayPoints(NOW);
        expect(saveSmokeFreeBonus).not.toHaveBeenCalled();
    });

    it('works several changes in a row out once', async () => {
        jest.useFakeTimers();
        jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() });
        const stop = startDayPoints();
        const change = jest.mocked(onDayChange).mock.calls[0]?.[0];
        change?.();
        change?.();
        await jest.runAllTimersAsync();
        expect(loadTreeRecords).toHaveBeenCalledTimes(1);
        stop();
        jest.useRealTimers();
    });
});
