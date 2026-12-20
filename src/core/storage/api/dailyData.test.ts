import { loadAllDailyDataFromDB, saveDailyDataToDB } from '../database';
import { loadStressLevels, loadWaterGlasses, saveStressLevel, saveWaterGlasses } from './dailyData';

jest.mock('../database', () => ({
    loadAllDailyDataFromDB: jest.fn(),
    saveDailyDataToDB: jest.fn(() => Promise.resolve(true)),
}));
jest.mock('./ensureDb', () => ({ ensureDbInitialized: jest.fn(() => Promise.resolve()) }));

describe('water per day', () => {
    beforeEach(() => jest.clearAllMocks());

    it('reads the glasses of a day, 0 when none or nonsense are noted', async () => {
        jest.mocked(loadAllDailyDataFromDB).mockResolvedValue({ '2026-12-20': { waterGlasses: 5 }, '2026-12-21': { waterGlasses: 'a lot' } });
        expect(await loadWaterGlasses('2026-12-20')).toBe(5);
        expect(await loadWaterGlasses('2026-12-21')).toBe(0);
        expect(await loadWaterGlasses('2026-12-22')).toBe(0);
    });

    it('notes the glasses and keeps what else the day holds', async () => {
        jest.mocked(loadAllDailyDataFromDB).mockResolvedValue({ '2026-12-20': { mood: 'good' } });
        await saveWaterGlasses('2026-12-20', 3);
        expect(saveDailyDataToDB).toHaveBeenCalledWith('2026-12-20', { mood: 'good', waterGlasses: 3 });
    });
});

describe('stress per day', () => {
    beforeEach(() => jest.clearAllMocks());

    it('reads the level of each day that has one (#317)', async () => {
        jest.mocked(loadAllDailyDataFromDB).mockResolvedValue({ '2026-12-20': { stressLevel: 4 }, '2026-12-21': { stressLevel: 9 } });
        expect(await loadStressLevels(['2026-12-20', '2026-12-21', '2026-12-22'])).toEqual({ '2026-12-20': 4 });
    });

    it('notes one level for several days, keeping what else each day holds, and clears it', async () => {
        jest.mocked(loadAllDailyDataFromDB).mockResolvedValue({ '2026-12-20': { waterGlasses: 3, stressLevel: 2 } });
        await saveStressLevel(['2026-12-20', '2026-12-21'], 5);
        expect(saveDailyDataToDB).toHaveBeenCalledWith('2026-12-20', { waterGlasses: 3, stressLevel: 5 });
        expect(saveDailyDataToDB).toHaveBeenCalledWith('2026-12-21', { stressLevel: 5 });
        await saveStressLevel(['2026-12-20'], null);
        expect(saveDailyDataToDB).toHaveBeenLastCalledWith('2026-12-20', { waterGlasses: 3 });
    });
});
