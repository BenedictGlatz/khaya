import type { Ingredient } from '@core/storage/types';
import { groupIngredientsBySection, NO_SECTION, stockPieces, stockStatus } from './stockState';

const ingredient = (id: number, storeSection: string | null): Ingredient => ({ id, name: `I${id}`, storeSection } as Ingredient);

describe('stockStatus', () => {
    it('is empty without stock, low under one package, ok otherwise', () => {
        expect(stockStatus({ gramsInStock: 0, gramsPerPackage: 150 })).toBe('empty');
        expect(stockStatus({ gramsInStock: 84, gramsPerPackage: 150 })).toBe('low');
        expect(stockStatus({ gramsInStock: 150, gramsPerPackage: 150 })).toBe('ok');
    });
});

describe('stockPieces', () => {
    it('has a piece per package and one to spare, at least two', () => {
        expect(stockPieces(400, 200)).toEqual([1, 1, 0]);
        expect(stockPieces(84, 150)).toEqual([0.56, 0]);
        expect(stockPieces(0, 250)).toEqual([0, 0]);
        expect(stockPieces(550, 300).map(piece => Math.round(piece * 100))).toEqual([100, 83, 0]);
    });

    it('stops at six pieces, and copes with no package size', () => {
        expect(stockPieces(10000, 100)).toHaveLength(6);
        expect(stockPieces(500, 0)).toEqual([0, 0]);
    });
});

describe('groupIngredientsBySection', () => {
    it('orders the sections by number, those without one last, with their names', () => {
        const sections = groupIngredientsBySection(
            [ingredient(1, '8'), ingredient(2, null), ingredient(3, '2'), ingredient(4, '8')],
            { 2: 'Vegan' },
        );
        expect(sections.map(section => section.key)).toEqual(['2', '8', NO_SECTION]);
        expect(sections[0]?.name).toBe('Vegan');
        expect(sections[1]?.ingredients.map(item => item.id)).toEqual([1, 4]);
    });
});
