import AsyncStorage from '@react-native-async-storage/async-storage';
import { AI_LIMIT_DOLLARS } from '@core/constants';
import { NO_AI_SPENDING, loadAiSpending, updateAiSpending } from '@core/storage';
import { countTurn, formatDollars, isBelowCent, limitToTell, noteLimitTold, spendingOn, stepLimit, withTurn } from './spending';

// The real one, as it is kept apart from the database.
jest.mock('@core/storage', () => jest.requireActual('@core/storage/api/aiSpending'));

const JANUARY = new Date(2027, 0, 31, 23, 59);
const FEBRUARY = new Date(2027, 1, 1, 0, 1);

describe('the spending of a month (#613)', () => {
    it('adds the turns up, and starts anew with the month, by the clock of the device', () => {
        const january = withTurn(withTurn({ ...NO_AI_SPENDING, limit: 1 }, 0.5, JANUARY), 0.75, JANUARY);
        expect(january).toEqual({ limit: 1, month: '2027-01', dollars: 1.25, hasUnpriced: false, hasWarned: false });
        expect(spendingOn(january, JANUARY)).toBe(january);
        expect(withTurn({ ...january, hasWarned: true, hasUnpriced: true }, 0.25, FEBRUARY)).toEqual({ limit: 1, month: '2027-02', dollars: 0.25, hasUnpriced: false, hasWarned: false });
    });

    it('counts nothing without a price, and remembers that something is missing', () => {
        expect(withTurn(withTurn(NO_AI_SPENDING, 0.5, JANUARY), null, JANUARY)).toMatchObject({ dollars: 0.5, hasUnpriced: true });
    });

    it('has something to say only over the limit, and once', () => {
        const spent = { ...NO_AI_SPENDING, dollars: 2 };
        expect(limitToTell(spent)).toBeNull();
        expect(limitToTell({ ...spent, limit: 2 })).toBeNull();
        expect(limitToTell({ ...spent, limit: 1 })).toBe(1);
        expect(limitToTell({ ...spent, limit: 1, hasWarned: true })).toBeNull();
    });

    it('steps the limit from off to the largest and back', () => {
        expect(stepLimit(null, 1)).toBe(1);
        expect(stepLimit(1, 1)).toBe(2);
        expect(stepLimit(1, -1)).toBeNull();
        expect(stepLimit(null, -1)).toBeNull();
        expect(stepLimit(AI_LIMIT_DOLLARS.max, 1)).toBe(AI_LIMIT_DOLLARS.max);
    });

    it('writes amounts in the language of the app', () => {
        expect(formatDollars(0.123, 'de')).toMatch(/^0,12\s\$$/);
        expect(formatDollars(2, 'de')).toMatch(/^2\s\$$/);
        expect(formatDollars(0.5, 'en')).toBe('$0.50');
        expect([0, 0.004, 0.01].map(isBelowCent)).toEqual([false, true, false]);
    });
});

describe('countTurn (#613)', () => {
    beforeEach(() => AsyncStorage.clear());

    it('names the limit until the user was told', async () => {
        await updateAiSpending(spending => ({ ...spending, limit: 1 }));
        expect(await countTurn(0.9)).toBeNull();
        expect(await countTurn(0.2)).toBe(1);
        // Nobody saw the first one, as the bubble was closed.
        expect(await countTurn(null)).toBe(1);
        await noteLimitTold();
        expect(await countTurn(0.2)).toBeNull();
        expect((await loadAiSpending()).dollars).toBeCloseTo(1.3);
    });
});
