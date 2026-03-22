import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkTheme, lightTheme } from './colors';
import { createLogger } from '../utils/logger';

const logger = createLogger('Theme');

const THEME_STORAGE_KEY = '@app_theme';

const ThemeContext = createContext({
    isDarkMode: true,
    colors: darkTheme,
    toggleTheme: () => { },
    setDarkMode: () => { },
});

/**
 * Theme provider component that manages dark/light mode state and persistence.
 * @param {object} props - Component props
 * @param {React.ReactNode} props.children - Child components to receive theme context
 * @returns {React.ReactElement} Theme context provider
 */
export const ThemeProvider = ({ children }) => {
    const [isDarkMode, setIsDarkMode] = useState(true);

    useEffect(() => {
        // Load saved theme preference
        loadThemePreference();
    }, []);

    const loadThemePreference = async () => {
        try {
            const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
            if (savedTheme !== null) {
                setIsDarkMode(savedTheme === 'dark');
            }
        } catch (error) {
            logger.error('Error loading theme preference:', error);
        }
    };

    const saveThemePreference = async (isDark) => {
        try {
            await AsyncStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
        } catch (error) {
            logger.error('Error saving theme preference:', error);
        }
    };

    const toggleTheme = () => {
        const newValue = !isDarkMode;
        setIsDarkMode(newValue);
        saveThemePreference(newValue);
    };

    const setDarkMode = (value) => {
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
 * @returns {{isDarkMode: boolean, colors: object, toggleTheme: Function, setDarkMode: Function}} Theme context value
 */
export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};

export default ThemeContext;
