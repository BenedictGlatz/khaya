import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import PopupMenu from './PopupMenu';
import type { PopupMenuProps } from './PopupMenu';

const show = (props: Partial<PopupMenuProps> = {}) => {
    const all: PopupMenuProps = {
        anchor: { place: { x: 200, y: 100, width: 100, height: 40 }, isMeasured: true }, width: 240, onClose: jest.fn(), testID: 'menu', title: 'Tuesday',
        entries: [
            { key: 'a', label: 'Boxing', checked: true, onPress: jest.fn(), testID: 'entry-a' },
            { key: 'b', label: 'Legs', checked: false, disabled: true, onPress: jest.fn(), testID: 'entry-b' },
        ],
        ...props,
    };
    render(<ThemeProvider><PopupMenu {...all} /></ThemeProvider>);
    return all;
};

describe('PopupMenu', () => {
    it('opens under what it belongs to, right edges in line', () => {
        show();
        expect(screen.getByTestId('menu')).toHaveStyle({ top: 144, left: 60, width: 240 });
    });

    it('moves up as far as it must to be seen whole', () => {
        show({ anchor: { place: { x: 200, y: 5000, width: 100, height: 40 }, isMeasured: true } });
        const { top } = screen.getByTestId('menu').props.style.flat().reduce((all: object, one: object | null) => ({ ...all, ...one }), {});
        expect(top).toBeLessThan(5000);
        expect(top).toBeGreaterThan(0);
    });

    it('does what is tapped, unless that is off, and closes with a tap beside it', () => {
        const { entries, onClose } = show();
        fireEvent.press(screen.getByTestId('entry-a'));
        fireEvent.press(screen.getByTestId('entry-b'));
        expect(entries[0]?.onPress).toHaveBeenCalledTimes(1);
        expect(entries[1]?.onPress).not.toHaveBeenCalled();
        expect(screen.getByTestId('entry-a').props.accessibilityState).toMatchObject({ checked: true });
        fireEvent.press(screen.getByTestId('menu-close'));
        expect(onClose).toHaveBeenCalled();
    });

    it('is nothing while closed', () => {
        show({ anchor: null });
        expect(screen.queryByTestId('menu')).toBeNull();
    });
});
