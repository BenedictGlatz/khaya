import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import TodayCard from './TodayCard';
import { sortByMealOrder, findNextMeal } from './useTodayNutrition';
import { ThemeProvider } from '@theme/ThemeContext';
import type { DayNutritionEntry } from '@core/storage/types';
import type { TodayCardProps } from './TodayCard';

const TARGETS = { calories: 2000, protein: 150, carbs: 225, fat: 55 };
const NONE = { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 };

// A full day-summary entry; only the id, name and calories matter to the card.
const meal = (entryId: string, dishName: string, calories: number): DayNutritionEntry => ({
    entryId, dishName, calories, protein: 0, carbs: 0, fat: 0, price: 0,
    servingsEaten: 1, consumedAt: null, mealSlot: 'lunch',
});

const renderCard = (props: Partial<TodayCardProps> = {}) => render(
    <ThemeProvider>
        <TodayCard
            nextMeal={null}
            consumed={NONE}
            targets={TARGETS}
            onToggleMeal={() => {}}
            {...props}
        />
    </ThemeProvider>,
);

describe('sortByMealOrder', () => {
    it('orders slots by when they are eaten, not by insertion', () => {
        const sorted = sortByMealOrder([
            { mealSlot: 'dinner' }, { mealSlot: 'breakfast' }, { mealSlot: 'lunch' },
        ]);
        expect(sorted.map((e) => e.mealSlot)).toEqual(['breakfast', 'lunch', 'dinner']);
    });

    it('puts unknown slots such as snacks after the named meals', () => {
        const sorted = sortByMealOrder([
            { mealSlot: 'snack1' }, { mealSlot: 'breakfast' },
        ]);
        expect(sorted.map((e) => e.mealSlot)).toEqual(['breakfast', 'snack1']);
    });

    it('does not mutate the input array', () => {
        const input = [{ mealSlot: 'dinner' }, { mealSlot: 'breakfast' }];
        sortByMealOrder(input);
        expect(input[0]?.mealSlot).toBe('dinner');
    });

    it('tolerates an empty or missing list', () => {
        expect(sortByMealOrder([])).toEqual([]);
        expect(sortByMealOrder(undefined)).toEqual([]);
    });
});

describe('findNextMeal', () => {
    it('returns the earliest meal that has not been checked off', () => {
        const next = findNextMeal([
            { mealSlot: 'dinner', consumedAt: null, dishName: 'Curry' },
            { mealSlot: 'breakfast', consumedAt: '2026-01-01T08:00:00Z', dishName: 'Oats' },
            { mealSlot: 'lunch', consumedAt: null, dishName: 'Salad' },
        ]);
        expect(next?.dishName).toBe('Salad');
    });

    it('returns null once everything is checked off', () => {
        expect(findNextMeal([{ mealSlot: 'lunch', consumedAt: '2026-01-01T12:00:00Z' }])).toBeNull();
    });

    it('returns null for an empty day', () => {
        expect(findNextMeal([])).toBeNull();
    });
});

describe('TodayCard', () => {
    it('offers the next meal with its meal and calories', () => {
        const { getByText } = renderCard({
            nextMeal: meal('7', 'Lasagne', 800.4),
        });
        expect(getByText('Lasagne')).toBeTruthy();
        expect(getByText('TodayCard:mealMeta')).toBeTruthy();
    });

    it('reports the entry id when the meal is checked off', () => {
        const onToggleMeal = jest.fn();
        const { getByText } = renderCard({
            nextMeal: meal('7', 'Lasagne', 800),
            onToggleMeal,
        });
        fireEvent.press(getByText('Lasagne'));
        expect(onToggleMeal).toHaveBeenCalledWith('7');
    });

    it('says so when nothing is planned', () => {
        const { getByText } = renderCard({ hasPlan: false });
        expect(getByText('TodayCard:nothingPlanned')).toBeTruthy();
    });

    it('says so when every meal is done', () => {
        const { getByText } = renderCard({ hasPlan: true, nextMeal: null });
        expect(getByText('TodayCard:allDone')).toBeTruthy();
    });

    it('shows the calories and macros eaten against their targets', () => {
        const { getByText, getAllByText } = renderCard({
            consumed: { calories: 1200, protein: 90, carbs: 130, fat: 30, price: 0 },
        });
        expect(getByText('1,200')).toBeTruthy();
        expect(getByText('TodayCard:ofTarget')).toBeTruthy();
        expect(getByText(/^90/)).toBeTruthy();
        expect(getAllByText(' / MacroBars:atLeast')).toHaveLength(3);
    });

    it('says how many calories are left, that the day is on target, or how many are too many', () => {
        const status = (calories: number) => {
            const { getByTestId, unmount } = renderCard({ calorieTolerance: 50, consumed: { ...NONE, calories } });
            const text = getByTestId('today-calorie-status').props.children as string;
            unmount();
            return text;
        };
        expect(status(1200)).toBe('TodayCard:left');
        expect(status(1980)).toBe('TodayCard:onTarget');
        expect(status(2300)).toBe('TodayCard:over');
    });

    it('opens the planner from its link', () => {
        const onOpenPlanner = jest.fn();
        const { getByText } = renderCard({ onOpenPlanner });
        fireEvent.press(getByText('TodayCard:toPlanner'));
        expect(onOpenPlanner).toHaveBeenCalled();
    });

    it('renders with zero targets without crashing', () => {
        // A profile with no activity data yields a zero target; the progress
        // ratio must not become NaN.
        const { getByText } = renderCard({
            targets: { calories: 0, protein: 0, carbs: 0, fat: 0 },
        });
        expect(getByText('TodayCard:ofTarget')).toBeTruthy();
    });
});
