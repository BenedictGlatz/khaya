import React from 'react';
import { StyleSheet } from 'react-native';
import { render } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { ThemeProvider } from '@theme/ThemeContext';
import BottomBarSpace from './index';

describe('BottomBarSpace', () => {
    it('leaves room for the bar and the home indicator', () => {
        const { getByTestId } = render(
            <SafeAreaInsetsContext.Provider value={{ top: 47, bottom: 34, left: 0, right: 0 }}>
                <ThemeProvider><BottomBarSpace /></ThemeProvider>
            </SafeAreaInsetsContext.Provider>,
        );
        expect(StyleSheet.flatten(getByTestId('bottom-bar-space').props.style).height).toBe(134);
    });
});
