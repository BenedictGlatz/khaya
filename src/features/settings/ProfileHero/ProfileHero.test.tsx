import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import ProfileHero from './ProfileHero';

const renderHero = (phaseDay: { day: number; total: number } | null, weight: number | null) => {
    const onEdit = jest.fn();
    const screen = render(
        <ThemeProvider>
            <ProfileHero name="Alex" phase="cut" phaseDay={phaseDay} calories={2502} weight={weight} protein={188} onEdit={onEdit} />
        </ThemeProvider>,
    );
    return { ...screen, onEdit };
};

describe('ProfileHero', () => {
    it('shows the name, the phase with its day, the targets, and opens the profile', () => {
        const { getByText, getByTestId, onEdit } = renderHero({ day: 20, total: 90 }, 95.6);
        expect(getByText('Alex')).toBeTruthy();
        expect(getByText('ProfileHero:phaseDay')).toBeTruthy();
        expect(getByTestId('settings-profile-weight')).toHaveTextContent(/95\.6/);
        fireEvent.press(getByTestId('settings-open-goals'));
        expect(onEdit).toHaveBeenCalled();
    });

    it('names only the phase outside a running one, and a dash without a weight', () => {
        const { getByText, getByTestId } = renderHero(null, null);
        expect(getByText('ProfileHero:cut')).toBeTruthy();
        expect(getByTestId('settings-profile-weight')).toHaveTextContent(/ProfileHero:noWeight/);
    });
});
