import React from 'react';
import type { ReactElement } from 'react';
import { Alert } from 'react-native';
import { render, fireEvent, act, waitFor } from '@testing-library/react-native';
import type { Ingredient } from '@core/storage/types';
import AddIngredientModal from './AddIngredientModal';
import { ThemeProvider } from '@theme/ThemeContext';

const renderWithTheme = (ui: ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

// The title and the save button share the text; the button comes last.
const pressSave = (getAllByText: (text: string) => { props: object }[]): void => {
    const matches = getAllByText('AddIngredientModal:addIngredient');
    fireEvent.press(matches[matches.length - 1]!);
};

describe('AddIngredientModal', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    // The section list loads its names when it mounts; let that finish inside act().
    const settle = () => act(async () => {
        await Promise.resolve();
    });

    it('saves a completed form', async () => {
        const onSave = jest.fn();
        const { getByPlaceholderText, getAllByPlaceholderText, getAllByText } = renderWithTheme(
            <AddIngredientModal visible onClose={jest.fn()} onSave={onSave} initialData={null} isEditing={false} />,
        );
        await settle();
        fireEvent.changeText(getByPlaceholderText('AddIngredientModal:ingredientNamePlaceholder'), 'Oats');
        fireEvent.changeText(getByPlaceholderText('500'), '1000');
        fireEvent.changeText(getByPlaceholderText('165'), '380');
        fireEvent.changeText(getByPlaceholderText('31'), '13');
        // Stock and carbs both show the placeholder "0"; carbs is the second.
        fireEvent.changeText(getAllByPlaceholderText('0')[1]!, '60');
        fireEvent.changeText(getByPlaceholderText('3.6'), '7');
        fireEvent.changeText(getByPlaceholderText('6.99'), '2.49');
        pressSave(getAllByText);
        expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ name: 'Oats', gramsPerPackage: 1000, pricePerPackage: 2.49 }));
    });

    it('saves an edited ingredient by itself, but not while a field is invalid', async () => {
        const onSave = jest.fn();
        const oats: Ingredient = {
            id: 4, name: 'Oats', gramsPerPackage: 500, gramsInStock: 0, caloriesPer100g: 380, proteinPer100g: 13, carbsPer100g: 60,
            fatPer100g: 7, pricePerPackage: 1, pricePerKg: 2, storeSection: null, createdAt: '', updatedAt: '',
        };
        const { getByTestId, queryByTestId } = renderWithTheme(
            <AddIngredientModal visible onClose={jest.fn()} onSave={onSave} initialData={oats} isEditing />,
        );
        await settle();
        expect(queryByTestId('ingredient-save')).toBeNull();
        fireEvent.changeText(getByTestId('ingredient-price'), '');
        expect(getByTestId('auto-save-problem')).toBeTruthy();
        fireEvent.changeText(getByTestId('ingredient-price'), '1,49');
        await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
        expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ name: 'Oats', pricePerPackage: 1.49 }));
    });

    it('folds the vitamins and minerals away, marks estimates and saves a typed value as typed', async () => {
        const onSave = jest.fn();
        const lentils: Ingredient = {
            id: 5, name: 'Lentils', gramsPerPackage: 500, gramsInStock: 0, caloriesPer100g: 350, proteinPer100g: 24, carbsPer100g: 50,
            fatPer100g: 1, pricePerPackage: 2, pricePerKg: 4, storeSection: null, createdAt: '', updatedAt: '',
            micronutrients: { iron: { amount: 6, origin: 'estimate' } },
        };
        const { getByTestId, queryByTestId, getByText, queryByText } = renderWithTheme(
            <AddIngredientModal visible onClose={jest.fn()} onSave={onSave} initialData={lentils} isEditing />,
        );
        await settle();
        expect(getByText('MicronutrientFieldsCard:filledWithEstimates')).toBeTruthy();
        expect(queryByTestId('ingredient-iron')).toBeNull();
        fireEvent.press(getByTestId('ingredient-micronutrients'));
        expect(getByTestId('ingredient-iron').props.value).toBe('6');
        expect(getByText('MicronutrientFieldsCard:estimated')).toBeTruthy();
        fireEvent.changeText(getByTestId('ingredient-iron'), '7,5');
        expect(queryByText('MicronutrientFieldsCard:estimated')).toBeNull();
        await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ micronutrients: { iron: { amount: 7.5, origin: 'typed' } } })));
    });

    it('shows an estimate of the sugar until it is typed over, and unknown fibre as empty', async () => {
        const onSave = jest.fn();
        const jam: Ingredient = {
            id: 6, name: 'Jam', gramsPerPackage: 340, gramsInStock: 0, caloriesPer100g: 250, proteinPer100g: 0, carbsPer100g: 60,
            fatPer100g: 0, pricePerPackage: 2, pricePerKg: 6, storeSection: null, createdAt: '', updatedAt: '',
            sugarFibre: { sugar: { amount: 55, origin: 'estimate' } },
        };
        const { getByTestId, getByText, queryByText } = renderWithTheme(
            <AddIngredientModal visible onClose={jest.fn()} onSave={onSave} initialData={jam} isEditing />,
        );
        await settle();
        expect(getByText('AddIngredientModal:estimated')).toBeTruthy();
        expect(getByTestId('ingredient-fibre').props.value).toBe('');
        fireEvent.changeText(getByTestId('ingredient-sugar'), '58');
        expect(queryByText('AddIngredientModal:estimated')).toBeNull();
        await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ sugarFibre: { sugar: { amount: 58, origin: 'typed' } } })));
    });

    it('names the first invalid field instead of saving', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const onSave = jest.fn();
        const { getAllByText } = renderWithTheme(
            <AddIngredientModal visible onClose={jest.fn()} onSave={onSave} initialData={null} isEditing={false} />,
        );
        await settle();
        pressSave(getAllByText);
        expect(alertSpy).toHaveBeenCalledWith('common:error', 'AddIngredientModal:missingName');
        expect(onSave).not.toHaveBeenCalled();
    });
});
