import React from 'react';
import type { ReactElement } from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import InputField from './InputField';
import { ThemeProvider } from '@theme/ThemeContext';

const renderWithTheme = (ui: ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('InputField', () => {
    it('renders with a label', () => {
        const { getByText } = renderWithTheme(
            <InputField label="Weight" value="" onChangeText={() => {}} />,
        );
        expect(getByText('Weight')).toBeTruthy();
    });

    it('calls onChangeText when text is entered', () => {
        const onChangeText = jest.fn();
        const { getByDisplayValue } = renderWithTheme(
            <InputField label="Name" value="John" onChangeText={onChangeText} />,
        );
        fireEvent.changeText(getByDisplayValue('John'), 'Jane');
        expect(onChangeText).toHaveBeenCalledWith('Jane');
    });

    it('displays a suffix when provided', () => {
        const { getByText } = renderWithTheme(
            <InputField label="Weight" value="80" onChangeText={() => {}} suffix="kg" />,
        );
        expect(getByText('kg')).toBeTruthy();
    });

    it('displays an error message when provided', () => {
        const { getByText } = renderWithTheme(
            <InputField label="Age" value="" onChangeText={() => {}} error="Required" />,
        );
        expect(getByText('Required')).toBeTruthy();
    });

    it('renders with placeholder text', () => {
        const { getByPlaceholderText } = renderWithTheme(
            <InputField label="Name" value="" onChangeText={() => {}} placeholder="Enter name" />,
        );
        expect(getByPlaceholderText('Enter name')).toBeTruthy();
    });
});
