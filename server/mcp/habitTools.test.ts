/**
 * @jest-environment node
 */
// Claude reads and logs contacts, sunscreen, smoking and alcohol, and reads the heart (#560).
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pullRecords, pushRecords } from '../sync';
import { TOOLS } from './tools';
import { DATA_KEYS, WHOLE_ENTRY } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
const DAY = '2026-12-30';
let context: ToolContext;

const push = (key: string, part: string, value: unknown): Promise<unknown> =>
    pushRecords(context.db, ME, [{ key, part, value: JSON.stringify(value), updatedAt: 1000 }]);
const stored = async (): Promise<unknown> => {
    const { records } = await pullRecords(context.db, ME, 0);
    const record = records.find(({ key, part }) => key === DATA_KEYS.dailyData && part === DAY);
    return record?.value ? JSON.parse(record.value) : undefined;
};
const call = async (name: string, args: Record<string, unknown>): Promise<Record<string, unknown>> => {
    const tool = TOOLS.find(candidate => candidate.name === name);
    if (!tool) throw new Error(`No tool ${name}`);
    return await tool.run(context, args) as Record<string, unknown>;
};
const showCards = (active: string[]): Promise<unknown> =>
    push(DATA_KEYS.homeCards, WHOLE_ENTRY, { order: ['contacts', 'sunscreen', 'alcohol', 'smoking', 'heart'], hidden: [], active });
const cardsOfDay = async (date = DAY): Promise<unknown> => (await call('get_day', { date })).cards;

beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => Date.parse('2026-12-30T18:00:00Z') };
    await push(DATA_KEYS.dailyData, DAY, { somethingNewer: 'kept' });
});

describe('contacts, sunscreen and smoking', () => {
    it('are noted as the app notes them, say what they replaced, and can be taken back', async () => {
        expect(await call('log_habit', { date: DAY, habit: 'contacts', done: true })).toEqual({ date: DAY, habit: 'contacts', done: true, replaced: null });
        expect(await call('log_smoking', { date: DAY, smoked: true })).toEqual({ date: DAY, smoked: true, replaced: null });
        expect(await stored()).toEqual({ somethingNewer: 'kept', contacts: true, smokeFree: false });
        expect(await call('log_smoking', { date: DAY, smoked: false })).toEqual({ date: DAY, smoked: false, replaced: true });
        await call('delete_day_entry', { date: DAY, entry: 'contacts' });
        await call('delete_day_entry', { date: DAY, entry: 'smoking' });
        expect(await stored()).toEqual({ somethingNewer: 'kept' });
        await expect(call('delete_day_entry', { date: DAY, entry: 'smoking' })).rejects.toThrow('nothing was deleted');
    });

    it('refuse another habit, a missing answer and a day to come', async () => {
        await expect(call('log_habit', { date: DAY, habit: 'mood', done: true })).rejects.toThrow('habit');
        await expect(call('log_habit', { date: DAY, habit: 'contacts' })).rejects.toThrow('true or false');
        await expect(call('log_smoking', { date: DAY, smoked: 'no' })).rejects.toThrow('true or false');
        await expect(call('log_smoking', { date: '2027-01-02', smoked: false })).rejects.toThrow('still to come');
    });
});

describe('log_alcohol', () => {
    it('adds drinks, adds up seven days, and takes one back by its id', async () => {
        await push(DATA_KEYS.dailyData, '2026-12-24', { alcoholDrinks: [{ id: 'a', drink: 'wine' }] });
        await push(DATA_KEYS.dailyData, '2026-12-23', { alcoholDrinks: [{ id: 'b', drink: 'wine' }] });
        const logged = await call('log_alcohol', { date: DAY, drink: 'beerLarge', count: 2 });
        expect(logged).toMatchObject({ gramsThisDay: 40, gramsInSevenDays: 52 });
        const [first] = logged.drinks as { id: string }[];
        await call('delete_day_entry', { date: DAY, entry: 'alcohol', id: first?.id });
        expect(await call('get_day_log', { cards: ['alcohol'], from: DAY })).toMatchObject({ days: [{ date: DAY, alcohol: { grams: 20, drinks: [{ drink: 'beerLarge' }] } }] });
    });

    it('notes that there was none, but not over drinks that are noted', async () => {
        await call('log_alcohol', { date: DAY, none: true });
        expect(await stored()).toEqual({ somethingNewer: 'kept', alcoholNone: true });
        await call('log_alcohol', { date: DAY, drink: 'spirits' });
        expect(await stored()).not.toHaveProperty('alcoholNone');
        await expect(call('log_alcohol', { date: DAY, none: true })).rejects.toThrow('1 drinks are noted');
        await expect(call('log_alcohol', { date: DAY })).rejects.toThrow('either');
        await expect(call('log_alcohol', { date: DAY, drink: 'wine', none: true })).rejects.toThrow('either');
        await expect(call('log_alcohol', { date: DAY, drink: 'water' })).rejects.toThrow('beerSmall');
        await expect(call('log_alcohol', { date: DAY, drink: 'wine', count: 50 })).rejects.toThrow('12');
    });
});

describe('get_day', () => {
    it('marks what passive cards assume, and has nothing for active ones', async () => {
        await showCards([]);
        // The sunscreen is not on Start in December.
        expect(await cardsOfDay()).toEqual({
            contacts: { done: true, assumed: true }, alcohol: { grams: 0, drinks: [], assumed: true }, smoking: { smokeFree: true, assumed: true }, heart: null,
        });
        expect(await cardsOfDay('2026-06-30')).toHaveProperty('sunscreen');
        await showCards(['contacts', 'alcohol', 'smoking', 'sunscreen']);
        expect(await cardsOfDay()).toEqual({ contacts: null, alcohol: null, smoking: null, heart: null });
    });

    it('gives the measured values of the heart', async () => {
        await showCards([]);
        await push(DATA_KEYS.dailyData, DAY, { healthPulse: 52, healthCardio: 48.5 });
        expect(await cardsOfDay()).toMatchObject({ heart: { pulseAsleep: 52, vo2max: 48.5 } });
    });
});
