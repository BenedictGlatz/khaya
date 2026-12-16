import { shoppingListText } from './shoppingListText';
import type { ShoppingItem, ShoppingSection } from '@core/calculations';

const item = (name: string, packagesToBuy: number): ShoppingItem => ({
    id: name.length, name, totalGrams: 0, gramsInStock: 0, neededGrams: 0, gramsPerPackage: 500,
    packagesToBuy, estimatedCost: 0, storeSection: null, pricePerPackage: 0,
});

const title = (section: ShoppingSection): string => section.customName ?? `Section ${section.key}`;

describe('shoppingListText', () => {
    it('writes a heading, then each section with what is left to buy', () => {
        const sections: ShoppingSection[] = [
            { key: '1', customName: 'Fruit', items: [item('Apples', 2), item('Pears', 0)] },
            { key: '2', customName: null, items: [item('Rice', 1)] },
        ];
        expect(shoppingListText('Cart 7.3. – 13.3.', sections, title)).toBe(
            'Cart 7.3. – 13.3.\n\nFruit\n- Apples: 2 × 500 g\n\nSection 2\n- Rice: 1 × 500 g',
        );
    });

    it('leaves out sections the stock already covers', () => {
        const sections: ShoppingSection[] = [{ key: '1', customName: null, items: [item('Pears', 0)] }];
        expect(shoppingListText('Cart', sections, title)).toBe('Cart');
    });
});
