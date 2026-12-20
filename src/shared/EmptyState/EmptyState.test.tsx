import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import EmptyState from './EmptyState';

describe('EmptyState', () => {
    it('says what is missing and goes where to add it', () => {
        const onAction = jest.fn();
        const { getByText, getByTestId } = render(
            <ThemeProvider>
                <EmptyState title="Nothing to buy" message="Plan meals." actionLabel="To the planner" onAction={onAction} actionTestID="go" />
            </ThemeProvider>,
        );
        expect(getByText('Nothing to buy')).toBeTruthy();
        expect(getByText('Plan meals.')).toBeTruthy();
        fireEvent.press(getByTestId('go'));
        expect(onAction).toHaveBeenCalled();
    });

    it('has no button without an action', () => {
        const { queryByRole } = render(
            <ThemeProvider>
                <EmptyState title="Empty" message="Nothing here." />
            </ThemeProvider>,
        );
        expect(queryByRole('button')).toBeNull();
    });
});
