import React from 'react';
import { act, render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { toLocalISODate } from '@core/utils/dates';
import DatePickerModal from './DatePickerModal';
import type { DatePickerModalProps } from './DatePickerModal';

const renderPicker = (props: Partial<DatePickerModalProps> = {}) => {
    const onConfirm = jest.fn();
    const all: DatePickerModalProps = {
        visible: true, title: 'Pick', selectedDate: new Date(2026, 0, 31), onConfirm, onClose: jest.fn(), ...props,
    };
    const screen = render(<ThemeProvider><DatePickerModal {...all} /></ThemeProvider>);
    const rerenderWith = (next: Partial<DatePickerModalProps>) =>
        screen.rerender(<ThemeProvider><DatePickerModal {...all} {...next} /></ThemeProvider>);
    return { ...screen, onConfirm, rerenderWith };
};

describe('DatePickerModal', () => {
    it('keeps the day inside a shorter month', () => {
        const { getByText, onConfirm } = renderPicker();
        fireEvent.press(getByText('common:month_feb'));
        fireEvent.press(getByText('common:confirm'));
        expect(toLocalISODate(onConfirm.mock.calls[0][0])).toBe('2026-02-28');
    });

    it('offers only the days of the selected month', () => {
        const { getByText, queryByText } = renderPicker({ selectedDate: new Date(2026, 1, 10) });
        expect(getByText('28')).toBeTruthy();
        expect(queryByText('29')).toBeNull();
    });

    it('opens on the date it is given each time', () => {
        const { getByText, onConfirm, rerenderWith } = renderPicker({ visible: false });
        rerenderWith({ visible: true, selectedDate: new Date(2026, 4, 5) });
        fireEvent.press(getByText('common:confirm'));
        expect(toLocalISODate(onConfirm.mock.calls[0][0])).toBe('2026-05-05');
    });

    it('chooses the entry a turned wheel comes to rest on in the middle', () => {
        jest.useFakeTimers();
        const { getByLabelText, getByText, onConfirm } = renderPicker({ selectedDate: new Date(2026, 0, 10) });
        // The month wheel turned by three entries: April in the middle.
        fireEvent.scroll(getByLabelText('DatePickerModal:month'), { nativeEvent: { contentOffset: { x: 0, y: 3 * 44 } } });
        act(() => { jest.advanceTimersByTime(200); });
        fireEvent.press(getByText('common:confirm'));
        expect(toLocalISODate(onConfirm.mock.calls[0][0])).toBe('2026-04-10');
        jest.useRealTimers();
    });
});
