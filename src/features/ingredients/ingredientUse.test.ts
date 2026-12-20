import type { Dish } from '@core/storage/types';
import { dishesUsing, namedDishes } from './ingredientUse';

const dish = (id: number, name: string, ingredientIds: number[]): Dish => ({
    id,
    name,
    servings: 1,
    image: null, mealKind: null, ingredients: ingredientIds.map(ingredientId => ({ ingredientId, grams: 100 })),
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFat: 0,
    totalPrice: 0,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
});

describe('dishesUsing', () => {
    const dishes = [dish(1, 'Bolognese', [10, 11]), dish(2, 'Porridge', [12]), dish(3, 'Lasagne', [11, 13])];

    it('finds every dish with one of the ingredients', () => {
        expect(dishesUsing([11], dishes).map(found => found.name)).toEqual(['Bolognese', 'Lasagne']);
        expect(dishesUsing([12, 13], dishes).map(found => found.name)).toEqual(['Porridge', 'Lasagne']);
    });

    it('finds none for unused ingredients', () => {
        expect(dishesUsing([99], dishes)).toEqual([]);
        expect(dishesUsing([], dishes)).toEqual([]);
    });
});

describe('namedDishes', () => {
    it('names up to three dishes and counts the rest', () => {
        const many = ['A', 'B', 'C', 'D', 'E'].map((name, index) => dish(index, name, [1]));
        expect(namedDishes(many)).toEqual({ names: 'A, B, C', more: 2 });
        expect(namedDishes(many.slice(0, 2))).toEqual({ names: 'A, B', more: 0 });
    });
});
