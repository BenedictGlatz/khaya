import { loadAllDailyDataFromDB, saveDailyDataToDB } from '../database';
import { loadWaterGlasses, saveWaterGlasses } from './dailyData';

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
