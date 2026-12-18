import type { DayMealPlan, MealPlanEntry } from '@core/storage/types';
import { averageWeekDay, eatenState, sumDay, targetStatus } from './plannerTotals';

const meal = (calories: number, protein: number): MealPlanEntry => ({
    entryId: String(calories), dishId: 1, dishName: 'Dish', servings: 1, servingsEaten: 1, consumedAt: null,
    calories, protein, carbs: 10, fat: 5, price: 0,
});

describe('sumDay', () => {
    it('adds every meal in every slot', () => {
        const plan: DayMealPlan = { breakfast: [meal(400, 20)], lunch: [meal(600, 40), meal(200, 5)] };
        expect(sumDay(plan)).toEqual({ calories: 1200, protein: 65, carbs: 30, fat: 15 });
    });

    it('is zero for an empty day', () => {
        expect(sumDay({})).toEqual({ calories: 0, protein: 0, carbs: 0, fat: 0 });
    });
});

describe('averageWeekDay', () => {
    it('divides the whole week by seven, counting empty days as zero', () => {
        const empty = { calories: 0, protein: 0, carbs: 0, fat: 0 };
        const week = [
            { calories: 2100, protein: 140, carbs: 210, fat: 70 },
            empty,
            { calories: 2800, protein: 140, carbs: 280, fat: 70 },
            empty, empty, empty, empty,
        ];
        expect(averageWeekDay(week)).toEqual({ calories: 700, protein: 40, carbs: 70, fat: 20 });
        expect(averageWeekDay([])).toEqual(empty);
    });
});

describe('targetStatus', () => {
    it('counts a figure within the tolerance as a hit', () => {
        expect(targetStatus(2050, 2000, 100)).toBe('hit');
        expect(targetStatus(1900, 2000, 100)).toBe('hit');
    });

    it('tells under from over', () => {
        expect(targetStatus(1800, 2000, 100)).toBe('under');
        expect(targetStatus(2200, 2000, 100)).toBe('over');
    });
});

describe('eatenState', () => {
    const ticked = { consumedAt: '2026-12-18T12:00:00.000Z' };
    const open = { consumedAt: null };

    it('says whether none, some or all meals are ticked off, and when there are none', () => {
        expect(eatenState([])).toBe('empty');
        expect(eatenState([open, open])).toBe('none');
        expect(eatenState([ticked, open])).toBe('some');
        expect(eatenState([ticked, ticked])).toBe('all');
    });
});
