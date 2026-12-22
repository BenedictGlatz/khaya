import { loadAppSettingFromDB, saveAppSettingToDB } from '../database';
import { loadCaffeineSettings, loadHomeCards, loadSaunaDaysOn, loadWaterGoal, saveCaffeineSettings, saveHomeCards, saveWaterGoal } from './homeCards';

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
        expect(await loadHomeCards()).toEqual({ order: ['today', 'phase', 'weight', 'water', 'stress', 'caffeine', 'activity'], hidden: ['water', 'stress', 'caffeine', 'activity'] });
    });
});

describe('the water goal', () => {
    beforeEach(() => jest.clearAllMocks());

    it('follows the recommendation (null) until set, and is kept within the limits', async () => {
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce(null);
        expect(await loadWaterGoal()).toBeNull();
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce(12);
        expect(await loadWaterGoal()).toBe(12);
        await saveWaterGoal(40);
        expect(saveAppSettingToDB).toHaveBeenCalledWith('water_goal_glasses', 24);
        await saveWaterGoal(null);
        expect(saveAppSettingToDB).toHaveBeenLastCalledWith('water_goal_glasses', null);
    });

    it('offers sauna days only once switched on', async () => {
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce(null);
        expect(await loadSaunaDaysOn()).toBe(false);
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce(true);
        expect(await loadSaunaDaysOn()).toBe(true);
    });
});

describe('the caffeine settings (#332)', () => {
    it('start with the defaults and are stored within their limits', async () => {
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce(null);
        expect(await loadCaffeineSettings()).toEqual({ halfLifeHours: 5, thresholdMg: 35 });
        await saveCaffeineSettings({ halfLifeHours: 6.5, thresholdMg: 500 });
        expect(saveAppSettingToDB).toHaveBeenLastCalledWith('caffeine', { halfLifeHours: 6.5, thresholdMg: 100 });
    });
});
