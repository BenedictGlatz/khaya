import { loadAppSettingFromDB, saveAppSettingToDB } from '../database';
import { loadCaffeineSettings, loadHomeCards, loadStepsGoal, loadUsualSauna, loadWaterCardMode, loadWaterGoal, loadWaterPerHour, saveCaffeineSettings, saveHomeCards, saveStepsGoal, saveUsualSauna, saveWaterCardMode, saveWaterGoal, saveWaterPerHour } from './homeCards';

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
        expect(await loadHomeCards()).toEqual({ order: ['today', 'phase', 'weight', 'water', 'sauna', 'stress', 'caffeine', 'activity', 'training', 'steps', 'sleep'], hidden: ['water', 'sauna', 'stress', 'caffeine', 'activity', 'training', 'steps', 'sleep'] });
    });
});

describe('the steps goal (#542)', () => {
    it('is 8000 until set, also when it cannot be read, and is kept within the limits', async () => {
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce(null);
        expect(await loadStepsGoal()).toBe(8000);
        jest.mocked(loadAppSettingFromDB).mockRejectedValueOnce(new Error('gone'));
        expect(await loadStepsGoal()).toBe(8000);
        await saveStepsGoal(90000);
        expect(saveAppSettingToDB).toHaveBeenLastCalledWith('steps_goal', 20000);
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

});

describe('what the water card does (#527)', () => {
    it('counts glasses until set, also when it is unknown or cannot be read', async () => {
        for (const stored of [null, 'other']) {
            jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce(stored);
            expect(await loadWaterCardMode()).toBe('track');
        }
        jest.mocked(loadAppSettingFromDB).mockRejectedValueOnce(new Error('gone'));
        expect(await loadWaterCardMode()).toBe('track');
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce('show');
        expect(await loadWaterCardMode()).toBe('show');
        await saveWaterCardMode('show');
        expect(saveAppSettingToDB).toHaveBeenLastCalledWith('water_card_mode', 'show');
    });
});

describe('the water for a strenuous hour (#438)', () => {
    it('is half a litre until set, and kept within the limits', async () => {
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce(null);
        expect(await loadWaterPerHour()).toBe(2);
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce(4);
        expect(await loadWaterPerHour()).toBe(4);
        await saveWaterPerHour(20);
        expect(saveAppSettingToDB).toHaveBeenLastCalledWith('water_per_strenuous_hour', 8);
    });
});

describe('the sauna card (#433)', () => {
    it('is there for whoever had sauna days on the water card', async () => {
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce({ order: ['water', 'today'], hidden: [] }).mockResolvedValueOnce(true);
        const cards = await loadHomeCards();
        expect(cards.order.slice(0, 2)).toEqual(['water', 'sauna']);
        expect(cards.hidden).not.toContain('sauna');
    });

    it('keeps the usual session within the limits', async () => {
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce(null);
        expect(await loadUsualSauna()).toEqual({ minutes: 20, temperature: 90 });
        await saveUsualSauna({ minutes: 15, temperature: 200 });
        expect(saveAppSettingToDB).toHaveBeenLastCalledWith('sauna_usual', { minutes: 15, temperature: 110 });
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
