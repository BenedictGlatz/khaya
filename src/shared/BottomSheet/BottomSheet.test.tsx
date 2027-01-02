import React from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import type { KeyboardEvent, KeyboardEventName } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import BottomSheet from './BottomSheet';

describe('BottomSheet', () => {
    it('shows its content and closes on a tap above it', () => {
        const onClose = jest.fn();
        const { getByText, getByTestId } = render(
            <ThemeProvider><BottomSheet visible onClose={onClose} testID="sheet"><Text>Inside</Text></BottomSheet></ThemeProvider>,
        );
        expect(getByText('Inside')).toBeTruthy();
        fireEvent.press(getByTestId('sheet-backdrop'));
        expect(onClose).toHaveBeenCalled();
    });

    it('leaves no room under content that reaches the lower edge itself', () => {
        const paddingOf = (isFlush: boolean): unknown => {
            const screen = render(<ThemeProvider><BottomSheet visible onClose={jest.fn()} isFlush={isFlush} testID="sheet"><Text>Inside</Text></BottomSheet></ThemeProvider>);
            return StyleSheet.flatten(screen.getByTestId('sheet').props.style).paddingBottom;
        };
        expect(paddingOf(false)).toBe(20);
        expect(paddingOf(true)).toBeUndefined();
    });

    describe('with the keyboard on Android', () => {
        const originalOS = Platform.OS;
        afterEach(() => {
            Platform.OS = originalOS;
            jest.restoreAllMocks();
        });

        it('stands above the open keyboard, and at the lower edge again once it closed', async () => {
            Platform.OS = 'android';
            const handlers: { name: KeyboardEventName; handler: (event: KeyboardEvent) => void }[] = [];
            jest.spyOn(Keyboard, 'addListener').mockImplementation((name, handler) => {
                handlers.push({ name, handler });
                return { remove: jest.fn() } as unknown as ReturnType<typeof Keyboard.addListener>;
            });
            const send = (name: KeyboardEventName, screenY: number) => act(async () => {
                const event = { endCoordinates: { screenX: 0, screenY, width: 400, height: 0 } } as KeyboardEvent;
                handlers.filter(entry => entry.name === name).forEach(entry => entry.handler(event));
            });
            const { UNSAFE_getByType } = render(
                <ThemeProvider><BottomSheet visible onClose={jest.fn()} avoidKeyboard><Text>Inside</Text></BottomSheet></ThemeProvider>,
            );
            // The view KeyboardAvoidingView draws; its bottom padding is what lifts the sheet.
            const overlay = () => UNSAFE_getByType(KeyboardAvoidingView).findAllByType(View)[0]!;
            const lift = (): unknown => StyleSheet.flatten(overlay().props.style).paddingBottom;
            // An edge-to-edge screen, 900 tall.
            await act(async () => {
                overlay().props.onLayout({ persist: jest.fn(), nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 900 } } });
            });
            expect(lift()).toBe(0);

            await send('keyboardDidShow', 600);
            expect(lift()).toBe(300);

            // Android gives the height without the system bars here, not the 900 of the screen.
            await send('keyboardDidHide', 828);
            expect(lift()).toBe(0);

            // And it works the second time too.
            await send('keyboardDidShow', 600);
            expect(lift()).toBe(300);
        });
    });
});
