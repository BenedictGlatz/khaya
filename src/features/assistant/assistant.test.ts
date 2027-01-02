import type { ToolUse } from '@core/ai';
import type { ListedTool } from '@core/ai/toolGroups';
import { getMealPlanForDate } from '@core/storage';
import '@i18n/i18n';
import { createConsent } from './consent';
import { localTime } from './localTime';
import { lineOf, linesOf, questionOf, subjectOf } from './toolText';
import strings from './toolText.i18n';

const call = (name: string, args: Record<string, unknown> = {}): ToolUse => ({ tool: { name, description: '', inputSchema: {} } satisfies ListedTool, args });
const NAMES = { dish: new Map([['1', 'Chili'], ['2', 'Curry']]), ingredient: new Map([['5', 'Oats']]), preset: new Map([['p', 'Cut']]), plan: new Map<string, string>() };
const TODAY = '2027-01-01';
const line = (name: string, args?: Record<string, unknown>) => Object.values(lineOf(call(name, args), NAMES, TODAY)).join(' | ');

describe('what the bubble says about a tool (#559)', () => {
    it('reads it from the call, with names for ids and the day unless it is today', () => {
        expect(line('log_water', { date: TODAY, add: 2 })).toBe('Water | +2 glasses');
        expect(line('log_habit', { date: TODAY, habit: 'sunscreen', done: true })).toBe('Sunscreen | yes');
        expect(line('log_smoking', { date: TODAY, smoked: false })).toBe('Smoking | smoke-free');
        expect(line('log_alcohol', { date: TODAY, drink: 'wine', count: 2 })).toBe('Alcohol | 2 × Wine');
        expect(line('set_meal', { date: TODAY, slot: 'dinner', dishes: [{ dishId: 1 }, { dishId: 2 }] })).toBe('Planned | Dinner: Chili, Curry');
        expect(line('log_water', { date: '2026-12-31', total: 8 })).toMatch(/^Water \| 8 glasses · .*31/);
        expect(line('delete_ingredients', { ids: [5] })).toBe('Ingredient deleted | Oats');
        expect(line('a_new_tool')).toBe('Changed | ');
    });

    it('shows the values of a meal without a dish, for what was eaten of it', () => {
        const meal = { date: TODAY, slot: 'snack1', name: 'Doner', calories: 800, protein: 40.4, carbs: 70, fat: 38, servings: 0.5 };
        expect(linesOf(call('add_one_off_meal', meal), NAMES, TODAY)).toEqual([{ label: 'Planned', value: 'Snack: Doner' }, { label: '400 kcal', value: 'P 20, C 35, F 19 g' }]);
        expect(linesOf(call('log_water', { add: 1 }), NAMES, TODAY)).toHaveLength(1);
    });

    it('asks in its own words, and names what it is about', () => {
        expect(questionOf(call('delete_dishes'))).toBe('Delete for good?');
        expect(questionOf(call('a_new_tool'))).toBe('Change this?');
        expect(subjectOf(call('delete_dishes', { ids: [1, 2] }), NAMES, TODAY)).toEqual({ label: 'Chili, Curry', value: '' });
    });

    it('has a question for every tool that is named with one', () => {
        for (const key of Object.keys(strings.en)) if (key.startsWith('ask_') && key !== 'ask_other') expect(strings.en).toHaveProperty(key.slice('ask_'.length));
    });
});

describe('createConsent', () => {
    const ask = jest.fn();
    beforeEach(() => ask.mockReset().mockResolvedValue(true));

    it('asks once for replacing meals in one answer, and every time before deleting', async () => {
        jest.mocked(getMealPlanForDate).mockResolvedValue({ dinner: [{ entryId: 'x' }] } as never);
        const consent = createConsent(ask);
        const meal = call('set_meal', { date: TODAY, slot: 'dinner' });
        expect([await consent(meal), await consent(meal)]).toEqual([true, true]);
        expect(ask).toHaveBeenCalledTimes(1);
        await consent(call('delete_dishes'));
        await consent(call('delete_dishes'));
        expect(ask).toHaveBeenCalledTimes(3);
    });

    it('does not ask where nothing was planned, and asks again after a no', async () => {
        jest.mocked(getMealPlanForDate).mockResolvedValue({ dinner: [{ entryId: 'x' }] } as never);
        const consent = createConsent(ask);
        expect(await consent(call('set_meal', { date: TODAY, slot: 'lunch' }))).toBe(true);
        expect(ask).not.toHaveBeenCalled();
        ask.mockResolvedValueOnce(false);
        expect(await consent(call('set_meal', { date: TODAY, slot: 'dinner' }))).toBe(false);
        expect(await consent(call('set_meal', { date: TODAY, slot: 'dinner' }))).toBe(true);
        expect(ask).toHaveBeenCalledTimes(2);
    });
});

describe('localTime', () => {
    it('has the clock and the offset', () => {
        expect(localTime(new Date(2027, 0, 1, 7, 5))).toMatch(/^2027-01-01T07:05[+-]\d{2}:\d{2}$/);
    });
});
