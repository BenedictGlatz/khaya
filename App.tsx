// The i18n setup must be the first import: it registers the translations
// before any component that uses them is imported or rendered.
import { i18nReady } from '@i18n/i18n';
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from '@navigation/AppNavigator';
import { ThemeProvider } from '@theme/ThemeContext';
import { initDatabase } from '@core/storage/database';
import { createLogger } from '@core/logger';
import StartupScreen from '@shared/StartupScreen';
import TopFade from '@shared/TopFade';

const logger = createLogger('App');

/**
 * The app's root: opens the database and applies the saved language, then
 * mounts the providers and the navigator. Screens can therefore assume both.
 * @returns The app
 */
export default function App(): ReactElement {
    const [isReady, setIsReady] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        // The saved language is applied while the database opens, so the first screen is in it.
        Promise.all([initDatabase(), i18nReady])
            .then(() => setIsReady(true))
            .catch((error: unknown) => {
                logger.error('Database initialization failed:', error);
                setErrorMessage(error instanceof Error ? error.message : String(error));
            });
    }, []);

    if (!isReady) {
        return <StartupScreen errorMessage={errorMessage} />;
    }

    return (
        <GestureHandlerRootView style={styles.container}>
            <SafeAreaProvider>
                <ThemeProvider>
                    <AppNavigator />
                    {/* Drawn over every screen, so scrolled content fades out under the status bar */}
                    <TopFade />
                </ThemeProvider>
            </SafeAreaProvider>
        </GestureHandlerRootView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
