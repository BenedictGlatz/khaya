import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import type { ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkTheme, lightTheme } from './colors';
import type { ThemeColors } from './colors';
import { applyAccent } from './accent';
import { createLogger } from '@core/logger';
import { loadAccentHue, saveAccentHue } from '@core/storage';

const logger = createLogger('Theme');

const THEME_STORAGE_KEY = '@app_theme';

/** Dark, light, or whichever the device is set to. */
export type ThemeMode = 'dark' | 'light' | 'system';

const THEME_MODES: readonly ThemeMode[] = ['dark', 'light', 'system'];

const isThemeMode = (value: string | null): value is ThemeMode =>
    value !== null && (THEME_MODES as readonly string[]).includes(value);

/** What {@link useTheme} hands to a component. */
export interface ThemeContextValue {
    /** Whether the dark palette is shown, whichever mode chose it. */
    isDarkMode: boolean;
    colors: ThemeColors;
    toggleTheme: () => void;
    setDarkMode: (value: boolean) => void;
    /** The mode as chosen; `system` follows the device. */
    themeMode: ThemeMode;
    setThemeMode: (mode: ThemeMode) => void;
    /** The hue of the chosen accent colour, or null for the default lime (#256). */
    accentHue: number | null;
    setAccentHue: (hue: number | null) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
    isDarkMode: true,
    colors: darkTheme,
    toggleTheme: () => { },
    setDarkMode: () => { },
    themeMode: 'dark',
    setThemeMode: () => { },
    accentHue: null,
    setAccentHue: () => { },
});

interface ThemeProviderProps {
    /** Child components to receive theme context. */
    children: ReactNode;
}

/**
 * Theme provider: the mode (dark, light or as the device), kept on this device, and the accent
 * colour, kept with the settings and so synced to every device of the account.
 * @param props - Component props
 * @param props.children - Child components to receive theme context
 * @returns Theme context provider
 */
export const ThemeProvider = ({ children }: ThemeProviderProps): React.ReactElement => {
    const [themeMode, setThemeModeState] = useState<ThemeMode>('dark');
    const [accentHue, setAccentHueState] = useState<number | null>(null);
    const deviceScheme = useColorScheme();

    useEffect(() => {
        // Load the saved mode and accent once; until then the dark default shows.
        const loadPreferences = async (): Promise<void> => {
            try {
                const savedMode = await AsyncStorage.getItem(THEME_STORAGE_KEY);
                if (isThemeMode(savedMode)) setThemeModeState(savedMode);
            } catch (error) {
                logger.error('Error loading theme preference:', error);
            }
            const savedHue = await loadAccentHue();
            if (savedHue !== null) setAccentHueState(savedHue);
        };
        void loadPreferences();
    }, []);

    const setThemeMode = (mode: ThemeMode): void => {
        setThemeModeState(mode);
        AsyncStorage.setItem(THEME_STORAGE_KEY, mode).catch((error: unknown) => {
            logger.error('Error saving theme preference:', error);
        });
    };

    const setAccentHue = (hue: number | null): void => {
        setAccentHueState(hue);
        void saveAccentHue(hue);
    };

    // 'system' follows the device; a device that says nothing counts as dark, the app's default.
    const isDarkMode = themeMode === 'system' ? deviceScheme !== 'light' : themeMode === 'dark';

    const toggleTheme = (): void => setThemeMode(isDarkMode ? 'light' : 'dark');
    const setDarkMode = (value: boolean): void => setThemeMode(value ? 'dark' : 'light');

    const colors = useMemo(
        () => applyAccent(isDarkMode ? darkTheme : lightTheme, accentHue, isDarkMode),
        [isDarkMode, accentHue],
    );

    return (
        <ThemeContext.Provider value={{ isDarkMode, colors, toggleTheme, setDarkMode, themeMode, setThemeMode, accentHue, setAccentHue }}>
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
