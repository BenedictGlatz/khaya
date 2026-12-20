import React from 'react';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import MacroShareBar from './MacroShareBar';

const piecesOf = (values: { protein: number; carbs: number; fat: number }) => {
    const { getByTestId } = render(<ThemeProvider><MacroShareBar values={values} testID="bar" /></ThemeProvider>);
    return getByTestId('bar').children;
};

describe('MacroShareBar', () => {
    it('draws a piece per macro that carries calories', () => {
        expect(piecesOf({ protein: 10, carbs: 0, fat: 5 })).toHaveLength(2);
    });

    it('draws an empty track without calories', () => {
        expect(piecesOf({ protein: 0, carbs: 0, fat: 0 })).toHaveLength(1);
    });
});
