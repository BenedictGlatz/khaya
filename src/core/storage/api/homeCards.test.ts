import { loadAppSettingFromDB, saveAppSettingToDB } from '../database';
import { loadHomeCards, loadWaterGoal, saveHomeCards, saveWaterGoal } from './homeCards';

jest.mock('../database', () => ({
    loadAppSettingFromDB: jest.fn(),
    saveAppSettingToDB: jest.fn(() => Promise.resolve(true)),
}));
jest.mock('./ensureDb', () => ({ ensureDbInitialized: jest.fn(() => Promise.resolve()) }));

describe('the cards of Start', () => {
    beforeEach(() => jest.clearAllMocks());

    it('are stored as an app setting and read back complete', async () => {
        const cards = { order: ['today', 'phase', 'weight', 'water'] as const, hidden: [] };
        await saveHomeCards({ order: [...cards.order], hidden: [] });
        expect(saveAppSettingToDB).toHaveBeenCalledWith('home_cards', { order: ['today', 'phase', 'weight', 'water'], hidden: [] });

        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce({ order: ['today'], hidden: [] });
        expect(await loadHomeCards()).toEqual({ order: ['today', 'phase', 'weight', 'water', 'stress'], hidden: ['water', 'stress'] });
    });
});

describe('the water goal', () => {
    beforeEach(() => jest.clearAllMocks());

    it('is 8 glasses until set, and kept within the limits', async () => {
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce(null);
        expect(await loadWaterGoal()).toBe(8);
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce(12);
        expect(await loadWaterGoal()).toBe(12);
        await saveWaterGoal(40);
        expect(saveAppSettingToDB).toHaveBeenCalledWith('water_goal_glasses', 24);
    });
});
