import React from 'react';
import type { ReactNode } from 'react';
import { Platform } from 'react-native';
import { renderHook } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import useSheetInsets from './useSheetInsets';

// A phone with a 24 pt status bar and a 16 pt gesture bar.
const metrics = {
    frame: { x: 0, y: 0, width: 400, height: 800 },
    insets: { top: 24, left: 0, right: 0, bottom: 16 },
};

const withInsets = ({ children }: { children: ReactNode }): React.ReactElement => (
    <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>
);

describe('useSheetInsets', () => {
    const originalOS = Platform.OS;

    afterEach(() => {
        Platform.OS = originalOS;
    });

    it('keeps an Android sheet clear of the status bar and the gesture bar', () => {
        Platform.OS = 'android';
        const { result } = renderHook(() => useSheetInsets(), { wrapper: withInsets });
        expect(result.current).toEqual({ paddingTop: 24, paddingBottom: 16 });
    });

    it('does the same on web, for the iPhone home-screen app', () => {
        Platform.OS = 'web';
        const { result } = renderHook(() => useSheetInsets(), { wrapper: withInsets });
        expect(result.current).toEqual({ paddingTop: 24, paddingBottom: 16 });
    });

    it('adds nothing on iOS, where the page sheet already sits below the status bar', () => {
        Platform.OS = 'ios';
        const { result } = renderHook(() => useSheetInsets(), { wrapper: withInsets });
        expect(result.current).toEqual({ paddingTop: 0, paddingBottom: 0 });
    });

    it('adds nothing outside a SafeAreaProvider', () => {
        Platform.OS = 'android';
        const { result } = renderHook(() => useSheetInsets());
        expect(result.current).toEqual({ paddingTop: 0, paddingBottom: 0 });
    });
});
