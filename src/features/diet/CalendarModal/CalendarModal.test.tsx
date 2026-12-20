import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import CalendarModal from './CalendarModal';

describe('CalendarModal', () => {
    it('jumps to today and closes', () => {
        const onSelectDate = jest.fn();
        const onClose = jest.fn();
        const { getByTestId } = render(
            <ThemeProvider>
                <CalendarModal visible weekStartDay={6} selectedDate="2026-11-03" todayDate="2026-12-20" onSelectDate={onSelectDate} onClose={onClose} />
            </ThemeProvider>,
        );
        fireEvent.press(getByTestId('calendar-today'));
        expect(onSelectDate).toHaveBeenCalledWith('2026-12-20');
        expect(onClose).toHaveBeenCalled();
    });
});
