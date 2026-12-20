import React from 'react';
import { Text } from 'react-native';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import FormSection from './FormSection';

describe('FormSection', () => {
    it('names its group as a heading above its fields', () => {
        const { getByRole, getByText } = render(
            <ThemeProvider><FormSection title="Prices"><Text>Price field</Text></FormSection></ThemeProvider>,
        );
        expect(getByRole('header')).toHaveTextContent('Prices');
        expect(getByText('Price field')).toBeTruthy();
    });
});
