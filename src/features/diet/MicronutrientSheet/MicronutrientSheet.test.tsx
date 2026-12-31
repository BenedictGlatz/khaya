import React from 'react';
import { fireEvent, render, within } from '@testing-library/react-native';
import type { DayMealPlan, Dish, Ingredient, MealPlanEntry } from '@core/storage/types';
import { ThemeProvider } from '@theme/ThemeContext';
import MicronutrientSheet from './MicronutrientSheet';

const ingredient = (id: number, micronutrients?: Ingredient['micronutrients']): Ingredient => ({
    id, name: `Food ${id}`, gramsPerPackage: 100, gramsInStock: 0, caloriesPer100g: 1, proteinPer100g: 1, carbsPer100g: 1, fatPer100g: 1,
    pricePerPackage: 1, pricePerKg: 10, storeSection: null, createdAt: '', updatedAt: '', micronutrients,
});
const dish = (id: number, ingredientId: number, grams: number): Dish => ({
    id, name: `Dish ${id}`, servings: 1, totalCalories: 1, totalProtein: 1, totalCarbs: 1, totalFat: 1, totalPrice: 1, image: null, mealKind: null,
    ingredients: [{ ingredientId, grams }], createdAt: '', updatedAt: '',
});
const meal = (dishId: number | null): MealPlanEntry => ({
    entryId: `${dishId}`, dishId, dishName: 'Meal', servings: 1, servingsEaten: 1, consumedAt: null, calories: 1, protein: 1, carbs: 1, fat: 1, price: 1,
});

const ingredients = [
    ingredient(1, { iron: { amount: 5, origin: 'estimate' }, vitaminC: { amount: 200, origin: 'typed' } }),
    ingredient(2, { magnesium: { amount: 40_000, origin: 'typed' } }),
];
const dishes = [dish(1, 1, 100), dish(2, 2, 1)];
const full: DayMealPlan = { lunch: [meal(1), meal(null)], supplements: [meal(2)] };

const targets = { calories: 2000, protein: 120, carbs: 130, fat: 60 };
const renderSheet = (week: DayMealPlan[], day: DayMealPlan, { age = 30, foods = ingredients } = {}) => render(
    <ThemeProvider>
        <MicronutrientSheet visible week={week} day={day} dishes={dishes} ingredients={foods}
            weekTargets={week.map(() => targets)} dayTargets={targets} person={{ gender: 'M', age }} onClose={jest.fn()} />
    </ThemeProvider>,
);

describe('MicronutrientSheet', () => {
    it('shows the week first: what could be low, what passes a limit and what is unknown', () => {
        const { getByTestId, getByText } = renderSheet([full, {}], {});
        expect(getByText('MicronutrientSheet:average')).toBeTruthy();
        expect(getByText('MicronutrientSheet:withoutRecipe')).toBeTruthy();
        expect(getByText('MicronutrientSheet:note')).toBeTruthy();

        const iron = within(getByTestId('micronutrient-iron'));
        expect(iron.getByText('MicronutrientSheet:low')).toBeTruthy();
        expect(iron.getByText('MicronutrientSheet:withoutValue')).toBeTruthy();
        const vitaminC = within(getByTestId('micronutrient-vitaminC'));
        expect(vitaminC.queryByText('MicronutrientSheet:low')).toBeNull();
        const magnesium = within(getByTestId('micronutrient-magnesium'));
        expect(magnesium.getByText('MicronutrientSheet:overAdded')).toBeTruthy();
        expect(magnesium.getByText('MicronutrientSheet:fromSupplements')).toBeTruthy();

        // Unknown is no zero: no bar and no word that it could be low.
        const zinc = within(getByTestId('micronutrient-zinc'));
        expect(zinc.getByText('MicronutrientSheet:unknown')).toBeTruthy();
        expect(zinc.queryByTestId('micronutrient-bar-zinc')).toBeNull();
        expect(zinc.queryByText('MicronutrientSheet:low')).toBeNull();
    });

    it('switches to the chosen day, and says when nothing is planned', () => {
        const { getByTestId, getByText, queryByTestId } = renderSheet([full], {});
        fireEvent.press(getByTestId('micronutrients-day'));
        expect(getByText('MicronutrientSheet:nothingPlanned')).toBeTruthy();
        expect(queryByTestId('micronutrient-iron')).toBeNull();
    });

    // One dish of 100 g a day, with that much sugar.
    const sweet = (sugar: number) => ({ foods: [{ ...ingredient(1), sugarFibre: { sugar: { amount: sugar, origin: 'typed' as const } } }] });
    const lunch: DayMealPlan = { lunch: [meal(1)] };

    it('holds sugar against its limit, and says what is above it (#567)', () => {
        const below = renderSheet([lunch], {}, sweet(90));
        expect(below.getByText('MicronutrientSheet:amountAtMost')).toBeTruthy();
        expect(below.queryByText('MicronutrientSheet:sugarOver')).toBeNull();
        below.unmount();
        expect(renderSheet([lunch], {}, sweet(95)).getByText('MicronutrientSheet:sugarOver')).toBeTruthy();
    });

    it('shows unknown fibre as unknown, without a bar, and names meals that miss from the sugar', () => {
        const { getByTestId, queryByTestId } = renderSheet([{ lunch: [meal(1), meal(2)] }], {}, sweet(10));
        expect(within(getByTestId('nutrient-fibre')).getByText('MicronutrientSheet:unknown')).toBeTruthy();
        expect(queryByTestId('nutrient-bar-fibre')).toBeNull();
        expect(within(getByTestId('nutrient-sugar')).getByText('MicronutrientSheet:mealsWithoutValue')).toBeTruthy();
    });

    it('compares nothing for a minor', () => {
        const { getByTestId, queryByTestId } = renderSheet([lunch], {}, { age: 16, ...sweet(95) });
        expect(within(getByTestId('nutrient-sugar')).getByText('MicronutrientSheet:amount')).toBeTruthy();
        expect(queryByTestId('nutrient-bar-sugar')).toBeNull();
    });
});
