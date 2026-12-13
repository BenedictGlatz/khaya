import React, { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkTheme, lightTheme } from './colors';
import type { ThemeColors } from './colors';
import { createLogger } from '@core/logger';

const logger = createLogger('Theme');

const THEME_STORAGE_KEY = '@app_theme';

/** What {@link useTheme} hands to a component. */
export interface ThemeContextValue {
    isDarkMode: boolean;
    colors: ThemeColors;
    toggleTheme: () => void;
    setDarkMode: (value: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
    isDarkMode: true,
    colors: darkTheme,
    toggleTheme: () => { },
    setDarkMode: () => { },
});

interface ThemeProviderProps {
    /** Child components to receive theme context. */
    children: ReactNode;
}

/**
 * Theme provider component that manages dark/light mode state and persistence.
 * @param props - Component props
 * @param props.children - Child components to receive theme context
 * @returns Theme context provider
 */
export const ThemeProvider = ({ children }: ThemeProviderProps): React.ReactElement => {
    const [isDarkMode, setIsDarkMode] = useState(true);

    useEffect(() => {
        // Load saved theme preference
        loadThemePreference();
    }, []);

    const loadThemePreference = async (): Promise<void> => {
        try {
            const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
            if (savedTheme !== null) {
                setIsDarkMode(savedTheme === 'dark');
            }
        } catch (error) {
            logger.error('Error loading theme preference:', error);
        }
    };

    const saveThemePreference = async (isDark: boolean): Promise<void> => {
        try {
            await AsyncStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
        } catch (error) {
            logger.error('Error saving theme preference:', error);
        }
    };

    const toggleTheme = (): void => {
        const newValue = !isDarkMode;
        setIsDarkMode(newValue);
        saveThemePreference(newValue);
    };

    const setDarkMode = (value: boolean): void => {
        setIsDarkMode(value);
        saveThemePreference(value);
    };

    const colors = isDarkMode ? darkTheme : lightTheme;

    return (
        <ThemeContext.Provider value={{ isDarkMode, colors, toggleTheme, setDarkMode }}>
            {children}
        </ThemeContext.Provider>
    );
};

/**
 * Hook to access the current theme colors and toggle functions.
 * @returns Theme context value
 */
export const useTheme = (): ThemeContextValue => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};

export default ThemeContext;
