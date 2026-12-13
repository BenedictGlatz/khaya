import React from 'react';
import { render, fireEvent, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import BirthdayField from './BirthdayField';

const renderField = (value: string, onChange = jest.fn()) => {
    render(
        <ThemeProvider>
            <BirthdayField label="Birthday" value={value} onChange={onChange} />
        </ThemeProvider>,
    );
    return onChange;
};

describe('BirthdayField', () => {
    it('shows a placeholder while no birthday is set', () => {
        renderField('');
        expect(screen.getByText('BirthdayField:placeholder')).toBeTruthy();
    });

    it('shows a stored birthday as DD.MM.YYYY, also one stored that way by older versions', () => {
        renderField('1995-12-24');
        expect(screen.getByText('24.12.1995')).toBeTruthy();
        screen.unmount();
        renderField('24.12.1995');
        expect(screen.getByText('24.12.1995')).toBeTruthy();
    });

    it('hands back the picked date as YYYY-MM-DD', () => {
        const onChange = renderField('1995-12-24');
        fireEvent.press(screen.getByTestId('profile-birthday'));
        // Pick the 3rd, then confirm.
        fireEvent.press(screen.getByText('3'));
        fireEvent.press(screen.getByText('common:confirm'));
        expect(onChange).toHaveBeenCalledWith('1995-12-03');
    });
});
