import { loadAllDailyDataFromDB, saveDailyDataToDB } from '../database';
import {
    addAlcoholDrink, addCaffeineIntake, loadAlcoholDays, loadCaffeineIntakes, loadIsMissed, loadSaunaDay, loadSaunaSession, loadSleepDays, loadStepsDays, loadStressLevels, loadTick, loadWaterGlasses, removeAlcoholDrink, removeCaffeineIntake, saveIsMissed, saveNoAlcohol, saveSaunaDay, saveSaunaSession, saveHealthSleep, saveHealthSteps, saveStepsDay, saveStressLevel, saveTick, saveTypedSleep, saveWaterGlasses,
} from './dailyData';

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

describe('sleep per night (#530)', () => {
    it('keeps the typed night beside the one from Apple Health, and writes only days with news', async () => {
        const health = { asleep: '23:10', awake: '06:50', minutes: 431 };
        const typed = { asleep: '22:30', awake: '06:50' };
        const days: Record<string, Record<string, unknown>> = { '2026-12-20': { waterGlasses: 3, sleep: typed }, '2026-12-21': { healthSleep: health } };
        jest.mocked(loadAllDailyDataFromDB).mockImplementation(async () => ({ ...days }));
        jest.mocked(saveDailyDataToDB).mockImplementation(async (date, data) => {
            days[date] = data;
            return true;
        });
        jest.mocked(saveDailyDataToDB).mockClear();
        expect(await saveHealthSleep([{ date: '2026-12-20', ...health }, { date: '2026-12-21', ...health }])).toBe(1);
        expect(saveDailyDataToDB).toHaveBeenCalledTimes(1);
        expect(days['2026-12-20']).toEqual({ waterGlasses: 3, sleep: typed, healthSleep: health });
        await saveTypedSleep('2026-12-20', null);
        expect(await loadSleepDays(['2026-12-20', '2026-12-22'])).toEqual({
            '2026-12-20': { typed: null, health }, '2026-12-22': { typed: null, health: null },
        });
        expect(days['2026-12-20']).toEqual({ waterGlasses: 3, healthSleep: health });
    });
});

describe('steps per day (#542)', () => {
    it('are read with the cycling, and replace what the day had without touching the rest', async () => {
        jest.mocked(loadAllDailyDataFromDB).mockResolvedValue({ '2026-12-20': { waterGlasses: 3, steps: 5200, cyclingMinutes: 20 } });
        expect(await loadStepsDays(['2026-12-20', '2026-12-21'])).toEqual({ '2026-12-20': { steps: 5200, cyclingMinutes: 20 }, '2026-12-21': { steps: 0, cyclingMinutes: 0 } });
        await saveStepsDay('2026-12-20', { steps: 6100, cyclingMinutes: 0 });
        expect(saveDailyDataToDB).toHaveBeenLastCalledWith('2026-12-20', { waterGlasses: 3, steps: 6100 });
    });

    it('take over Apple Health\'s totals, keep the cycling, and leave a corrected day and days without news unwritten (#546)', async () => {
        const days: Record<string, Record<string, unknown>> = {
            '2026-12-20': { waterGlasses: 3, steps: 3000, cyclingMinutes: 20 },
            '2026-12-21': { steps: 9000, healthSteps: 9000 },
        };
        jest.mocked(loadAllDailyDataFromDB).mockImplementation(async () => ({ ...days }));
        jest.mocked(saveDailyDataToDB).mockImplementation(async (date, data) => {
            days[date] = data;
            return true;
        });
        jest.mocked(saveDailyDataToDB).mockClear();
        const totals = [{ date: '2026-12-20', steps: 5200 }, { date: '2026-12-21', steps: 9000 }];
        expect(await saveHealthSteps(totals)).toBe(1);
        expect(days['2026-12-20']).toEqual({ waterGlasses: 3, steps: 5200, healthSteps: 5200, cyclingMinutes: 20 });
        // Lowered by hand, the number stays although the server sends the same total again.
        await saveStepsDay('2026-12-20', { steps: 4000, cyclingMinutes: 20 });
        jest.mocked(saveDailyDataToDB).mockClear();
        expect(await saveHealthSteps(totals)).toBe(0);
        expect(saveDailyDataToDB).not.toHaveBeenCalled();
        expect(await loadStepsDays(['2026-12-20'])).toEqual({ '2026-12-20': { steps: 4000, cyclingMinutes: 20 } });
    });
});

describe('sauna days', () => {
    it('are marked on the day, and two changes at once keep each other', async () => {
        const days: Record<string, Record<string, unknown>> = {};
        jest.mocked(loadAllDailyDataFromDB).mockImplementation(async () => ({ ...days }));
        jest.mocked(saveDailyDataToDB).mockImplementation(async (date, data) => {
            days[date] = data;
            return true;
        });
        await Promise.all([saveWaterGlasses('2026-12-20', 3), saveSaunaDay('2026-12-20', true)]);
        expect(days['2026-12-20']).toEqual({ waterGlasses: 3, saunaDay: true });
        expect(await loadSaunaDay('2026-12-20')).toBe(true);
        // Taken away it stays so, even on a weekly sauna day; a day without a choice follows those (#399).
        await saveSaunaDay('2026-12-20', false);
        expect(await loadSaunaDay('2026-12-20')).toBe(false);
        expect(await loadSaunaDay('2026-12-21')).toBeNull();
        // A session of the day's own, until it is the usual one again (#433).
        await saveSaunaSession('2026-12-20', { minutes: 30, temperature: 80 });
        expect(await loadSaunaSession('2026-12-20')).toEqual({ minutes: 30, temperature: 80 });
        await saveSaunaSession('2026-12-20', null);
        expect(await loadSaunaSession('2026-12-20')).toBeNull();
        expect(days['2026-12-20']).toMatchObject({ waterGlasses: 3, saunaDay: false });
    });
});

describe('stress per day', () => {
    beforeEach(() => jest.clearAllMocks());

    it('reads the level of each day that has one (#317)', async () => {
        jest.mocked(loadAllDailyDataFromDB).mockResolvedValue({ '2026-12-20': { stressLevel: 4 }, '2026-12-21': { stressLevel: 9 } });
        expect(await loadStressLevels(['2026-12-20', '2026-12-21', '2026-12-22'])).toEqual({ '2026-12-20': 4 });
    });

    it('notes one level for several days, keeping what else each day holds', async () => {
        jest.mocked(loadAllDailyDataFromDB).mockResolvedValue({ '2026-12-20': { waterGlasses: 3, stressLevel: 2 } });
        await saveStressLevel(['2026-12-20', '2026-12-21'], 5);
        expect(saveDailyDataToDB).toHaveBeenCalledWith('2026-12-20', { waterGlasses: 3, stressLevel: 5 });
        expect(saveDailyDataToDB).toHaveBeenCalledWith('2026-12-21', { stressLevel: 5 });
    });
});

describe('caffeine per day (#332)', () => {
    it('files each intake under its day, keeps two added at once, and takes one back', async () => {
        const days: Record<string, Record<string, unknown>> = { '2026-12-22': { waterGlasses: 3 } };
        jest.mocked(loadAllDailyDataFromDB).mockImplementation(async () => ({ ...days }));
        jest.mocked(saveDailyDataToDB).mockImplementation(async (date, data) => {
            days[date] = data;
            return true;
        });
        const late = { id: 'late', at: new Date(2026, 11, 21, 23, 30).toISOString(), mg: 80 };
        const morning = { id: 'morning', at: new Date(2026, 11, 22, 8, 0).toISOString(), mg: 90, drink: 'coffee' as const };
        const noon = { id: 'noon', at: new Date(2026, 11, 22, 12, 0).toISOString(), mg: 80 };
        await Promise.all([addCaffeineIntake(late), addCaffeineIntake(morning), addCaffeineIntake(noon)]);
        expect(days['2026-12-21']).toEqual({ caffeineIntakes: [late] });
        expect(days['2026-12-22']).toEqual({ waterGlasses: 3, caffeineIntakes: [morning, noon] });
        expect(await loadCaffeineIntakes(['2026-12-22', '2026-12-21'])).toEqual([noon, morning, late]);

        await removeCaffeineIntake(morning);
        await removeCaffeineIntake(noon);
        expect(days['2026-12-22']).toEqual({ waterGlasses: 3 });
    });
});

describe('what the user says about a day (#565, #568)', () => {
    const DAY = '2026-12-20';
    let days: Record<string, Record<string, unknown>>;
    beforeEach(() => {
        days = { [DAY]: { waterGlasses: 3 } };
        jest.mocked(loadAllDailyDataFromDB).mockImplementation(async () => ({ ...days }));
        jest.mocked(saveDailyDataToDB).mockImplementation(async (date, data) => {
            days[date] = data;
            return true;
        });
    });

    it('keeps only what differs from a passive card, and a tick with its no', async () => {
        await saveIsMissed(DAY, 'water', true);
        await saveTick(DAY, 'smoking', false);
        expect(days[DAY]).toEqual({ waterGlasses: 3, waterMissed: true, smokeFree: false });
        expect([await loadIsMissed(DAY, 'water'), await loadIsMissed(DAY, 'steps'), await loadTick(DAY, 'smoking'), await loadTick(DAY, 'contacts')])
            .toEqual([true, false, false, null]);
        await saveIsMissed(DAY, 'water', false);
        await saveTick(DAY, 'smoking', null);
        expect(days[DAY]).toEqual({ waterGlasses: 3 });
    });

    it('takes the tick for no alcohol away with the first drink', async () => {
        await saveNoAlcohol(DAY, true);
        expect((await loadAlcoholDays([DAY]))[DAY]).toEqual({ drinks: [], isNoneNoted: true });
        await addAlcoholDrink(DAY, { id: 'a', drink: 'wine' });
        await addAlcoholDrink(DAY, { id: 'b', drink: 'beerSmall' });
        expect(days[DAY]).toEqual({ waterGlasses: 3, alcoholDrinks: [{ id: 'a', drink: 'wine' }, { id: 'b', drink: 'beerSmall' }] });
        await removeAlcoholDrink(DAY, 'a');
        await removeAlcoholDrink(DAY, 'b');
        expect(days[DAY]).toEqual({ waterGlasses: 3 });
    });
});
