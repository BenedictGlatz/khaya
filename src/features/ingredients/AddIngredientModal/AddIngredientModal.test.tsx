import React from 'react';
import type { ReactElement } from 'react';
import { Alert } from 'react-native';
import { render, fireEvent, act } from '@testing-library/react-native';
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
