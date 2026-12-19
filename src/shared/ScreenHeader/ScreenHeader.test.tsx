import React from 'react';
import { Text } from 'react-native';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import ScreenHeader from './ScreenHeader';

describe('ScreenHeader', () => {
    it('shows the title as a heading, with the lines around it and the buttons', () => {
        const { getByRole, getByText } = render(
            <ThemeProvider>
                <ScreenHeader title="Planner" eyebrow="Hello" subtitle="This week"><Text>button</Text></ScreenHeader>
            </ThemeProvider>,
        );
        expect(getByRole('header', { name: 'Planner' })).toBeTruthy();
        expect(getByText('Hello')).toBeTruthy();
        expect(getByText('This week')).toBeTruthy();
        expect(getByText('button')).toBeTruthy();
    });

    it('shows a leading button left of the title', () => {
        const { getByText } = render(
            <ThemeProvider><ScreenHeader title="Settings" leading={<Text>back</Text>} /></ThemeProvider>,
        );
        expect(getByText('back')).toBeTruthy();
    });
});
