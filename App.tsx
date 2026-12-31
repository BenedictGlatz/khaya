// The i18n setup must be the first import: it registers the translations
// before any component that uses them is imported or rendered.
import { i18nReady } from '@i18n/i18n';
import React, { Suspense, lazy, useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import AppNavigator from '@navigation/AppNavigator';
import { ThemeProvider } from '@theme/ThemeContext';
import { initDatabase } from '@core/storage/database';
import { createLogger } from '@core/logger';
import { startSounds } from '@core/sound';
import StartupOverlay from '@shared/StartupOverlay';
import AlertHost from '@shared/AlertHost';
import { LickHost } from '@features/dashboard/ChameleonLick';
import { WorkoutDoneHost } from '@features/training/WorkoutDone';
import { FONT_FILES } from '@theme/fonts';

const logger = createLogger('App');

// A page for trying the tree out (#563), at /#tree-lab. Metro puts the variable's value in and drops the
// import where it is not set, so the app people use contains neither the page nor, so far, the tree.
const TreeLab = process.env.EXPO_PUBLIC_TREE_LAB === '1' ? lazy(() => import('@features/tree/TreeLab')) : null;
const showsTreeLab = TreeLab !== null && globalThis.location?.hash.startsWith('#tree-lab') === true;

/**
 * The app's root: opens the database, applies the saved language and loads
 * the fonts, then mounts the providers and the navigator under the loading
 * screen, which fades away. Screens can therefore assume all three.
 * @returns The app
 */
export default function App(): ReactElement {
    const [isReady, setIsReady] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    // A font that fails to load is no reason to keep the app closed: the text
    // then falls back to the system font.
    const [fontsLoaded, fontError] = useFonts(FONT_FILES);

    useEffect(() => startSounds(), []);

    useEffect(() => {
        if (fontError) logger.warn('Fonts could not be loaded, using the system font:', fontError);
    }, [fontError]);

    useEffect(() => {
        // The saved language is applied while the database opens, so the first screen is in it.
        Promise.all([initDatabase(), i18nReady])
            .then(() => setIsReady(true))
            .catch((error: unknown) => {
                logger.error('Database initialization failed:', error);
                setErrorMessage(error instanceof Error ? error.message : String(error));
            });
    }, []);

    const appReady = isReady && (fontsLoaded || fontError !== null);

    // The app mounts under the loading screen once ready; the loading screen then fades away,
    // after a short minimum so a quick start does not flash (StartupOverlay).
    return (
        <View style={styles.container}>
            {appReady ? (
                <GestureHandlerRootView style={styles.container}>
                    <SafeAreaProvider>
                        <ThemeProvider>
                            {TreeLab && showsTreeLab ? <Suspense fallback={null}><TreeLab /></Suspense> : <AppNavigator />}
                            {/* The chameleon licking the screen: over pages and bar, under the messages */}
                            <LickHost />
                            {/* "Done!" after a workout, from its last tick into the tree */}
                            <WorkoutDoneHost />
                            {/* Shows the app's questions and messages (confirmAlert, messageAlert) in its own dialog */}
                            <AlertHost />
                        </ThemeProvider>
                    </SafeAreaProvider>
                </GestureHandlerRootView>
            ) : null}
            <StartupOverlay ready={appReady} errorMessage={errorMessage} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
