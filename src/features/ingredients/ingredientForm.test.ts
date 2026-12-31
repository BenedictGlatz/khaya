import {
    EMPTY_INGREDIENT_FORM,
    nextSectionKey,
    pricePerKgText,
    selectionAfterSectionDelete,
    sortSectionKeys,
    toFormValues,
    typeNutrient,
    validateIngredientForm,
} from './ingredientForm';
import type { IngredientFormValues, MicronutrientFields } from './ingredientForm';
import type { MicronutrientKey } from '@core/constants/micronutrients';
import type { Ingredient } from '@core/storage/types';

const filledForm: IngredientFormValues = {
    name: ' Chicken breast ',
    gramsPerPackage: '500',
    gramsInStock: '',
    caloriesPer100g: '165',
    proteinPer100g: '31',
    carbsPer100g: '0',
    fatPer100g: '3.6',
    pricePerPackage: '6.99',
    storeSection: '2',
    micronutrients: {},
    sugarFibre: {},
};

describe('validateIngredientForm', () => {
    it('builds the ingredient from a complete form', () => {
        expect(validateIngredientForm(filledForm)).toEqual({
            ingredient: {
                name: 'Chicken breast',
                gramsPerPackage: 500,
                gramsInStock: 0,
                caloriesPer100g: 165,
                proteinPer100g: 31,
                carbsPer100g: 0,
                fatPer100g: 3.6,
                pricePerPackage: 6.99,
                storeSection: '2',
                micronutrients: {},
                sugarFibre: {},
            },
        });
    });

    it('stores no section as null', () => {
        const result = validateIngredientForm({ ...filledForm, storeSection: '' });
        expect('ingredient' in result && result.ingredient.storeSection).toBeNull();
    });

    it.each([
        [{ name: '  ' }, 'missingName'],
        [{ gramsPerPackage: '0' }, 'invalidGrams'],
        [{ caloriesPer100g: '' }, 'invalidCalories'],
        [{ proteinPer100g: '-1' }, 'invalidProtein'],
        [{ carbsPer100g: 'abc' }, 'invalidCarbs'],
        [{ fatPer100g: '' }, 'invalidFat'],
        [{ pricePerPackage: '0' }, 'invalidPrice'],
    ])('rejects %p with %s', (change, problem) => {
        expect(validateIngredientForm({ ...filledForm, ...change })).toEqual({ problem });
    });

    it('allows zero for nutrition values but not for package size or price', () => {
        const zeroNutrition = { ...filledForm, caloriesPer100g: '0', proteinPer100g: '0', fatPer100g: '0' };
        expect('ingredient' in validateIngredientForm(zeroNutrition)).toBe(true);
    });
});

describe('toFormValues', () => {
    it('turns a stored ingredient into text fields', () => {
        const ingredient: Ingredient = {
            id: 1, name: 'Rice', gramsPerPackage: 1000, gramsInStock: 250, caloriesPer100g: 130, proteinPer100g: 2.7,
            carbsPer100g: 28, fatPer100g: 0.3, pricePerPackage: 2.49, pricePerKg: 2.49, storeSection: null,
            createdAt: '', updatedAt: '',
        };
        expect(toFormValues(ingredient)).toEqual({
            name: 'Rice', gramsPerPackage: '1000', gramsInStock: '250', caloriesPer100g: '130', proteinPer100g: '2.7',
            carbsPer100g: '28', fatPer100g: '0.3', pricePerPackage: '2.49', storeSection: '',
            micronutrients: {},
            sugarFibre: {},
        });
    });

    it('starts a new form with zero stock', () => {
        expect(EMPTY_INGREDIENT_FORM.gramsInStock).toBe('0');
    });
});

describe('pricePerKgText', () => {
    it('derives the kilo price', () => {
        expect(pricePerKgText('500', '6.99')).toBe('13.98');
    });

    it('shows 0.00 until both fields are positive numbers', () => {
        expect(pricePerKgText('', '6.99')).toBe('0.00');
        expect(pricePerKgText('500', '0')).toBe('0.00');
    });
});

describe('store sections', () => {
    it('sorts keys numerically', () => {
        expect(sortSectionKeys(['10', '2', '1'])).toEqual(['1', '2', '10']);
    });

    it('numbers a new section one above the highest', () => {
        expect(nextSectionKey(['1', '5', '3'])).toBe('6');
        expect(nextSectionKey([])).toBe('1');
    });

    it('moves the selection with the renumbering after a delete', () => {
        expect(selectionAfterSectionDelete('3', '3')).toBe('');
        expect(selectionAfterSectionDelete('4', '2')).toBe('3');
        expect(selectionAfterSectionDelete('1', '2')).toBe('1');
        expect(selectionAfterSectionDelete('', '2')).toBe('');
    });
});

describe('vitamins and minerals in the form', () => {
    it('keeps an estimate until it is typed over, and drops an emptied field', () => {
        const fields: MicronutrientFields = { iron: { text: '2.1', origin: 'estimate' }, zinc: { text: '1', origin: 'estimate' } };
        expect(validateIngredientForm({ ...filledForm, micronutrients: fields })).toMatchObject({
            ingredient: { micronutrients: { iron: { amount: 2.1, origin: 'estimate' }, zinc: { amount: 1, origin: 'estimate' } } },
        });
        const typed = typeNutrient(typeNutrient<MicronutrientKey>(fields, 'iron', '3,5'), 'zinc', '');
        const result = validateIngredientForm({ ...filledForm, micronutrients: typed });
        // Zinc is unknown again, not 0.
        expect('ingredient' in result && result.ingredient.micronutrients).toEqual({ iron: { amount: 3.5, origin: 'typed' } });
    });

    it('takes a typed 0 as a value and refuses what is no number', () => {
        const zero = validateIngredientForm({ ...filledForm, micronutrients: typeNutrient({}, 'vitaminC', '0') });
        expect('ingredient' in zero && zero.ingredient.micronutrients).toEqual({ vitaminC: { amount: 0, origin: 'typed' } });
        expect(validateIngredientForm({ ...filledForm, micronutrients: typeNutrient({}, 'vitaminC', 'abc') })).toEqual({ problem: 'invalidMicronutrient' });
    });
});

describe('sugar and fibre in the form', () => {
    it('stores only what was entered, a 0 included', () => {
        const result = validateIngredientForm({ ...filledForm, sugarFibre: typeNutrient({}, 'sugar', '0') });
        expect('ingredient' in result && result.ingredient.sugarFibre).toEqual({ sugar: { amount: 0, origin: 'typed' } });
        const empty = validateIngredientForm(filledForm);
        expect('ingredient' in empty && empty.ingredient.sugarFibre).toEqual({});
    });

    it('refuses what is no number', () => {
        expect(validateIngredientForm({ ...filledForm, sugarFibre: typeNutrient({}, 'fibre', 'x') })).toEqual({ problem: 'invalidSugarFibre' });
    });
});
