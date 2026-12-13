import React from 'react';
import { render, fireEvent, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import SearchField from './SearchField';

const renderField = (value: string, onChangeText = jest.fn()) => {
    render(
        <ThemeProvider>
            <SearchField value={value} onChangeText={onChangeText} testID="search" />
        </ThemeProvider>,
    );
    return onChangeText;
};

describe('SearchField', () => {
    it('passes on what is typed', () => {
        const onChangeText = renderField('');
        fireEvent.changeText(screen.getByTestId('search'), 'rice');
        expect(onChangeText).toHaveBeenCalledWith('rice');
    });

    it('offers to clear only while something is typed, and clears', () => {
        renderField('');
        expect(screen.queryByLabelText('SearchField:clear')).toBeNull();
        screen.unmount();

        const onChangeText = renderField('rice');
        fireEvent.press(screen.getByLabelText('SearchField:clear'));
        expect(onChangeText).toHaveBeenCalledWith('');
    });
});
