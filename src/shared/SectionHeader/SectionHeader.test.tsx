import React from 'react';
import { Text } from 'react-native';
import { render, fireEvent, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import SectionHeader from './SectionHeader';

describe('SectionHeader', () => {
    it('shows the title and what comes after it, and no link without an action', () => {
        render(
            <ThemeProvider>
                <SectionHeader title="Today"><Text>As planned</Text></SectionHeader>
            </ThemeProvider>,
        );
        expect(screen.getByRole('header').props.children).toBe('Today');
        expect(screen.getByText('As planned')).toBeTruthy();
        expect(screen.queryByRole('link')).toBeNull();
    });

    it('runs the action from its link', () => {
        const onAction = jest.fn();
        render(
            <ThemeProvider>
                <SectionHeader title="Today" actionLabel="To the planner" onAction={onAction} />
            </ThemeProvider>,
        );
        fireEvent.press(screen.getByText('To the planner'));
        expect(onAction).toHaveBeenCalled();
    });
});
