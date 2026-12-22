import React, { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, Text } from 'react-native';
import { darkTheme } from '@theme/colors';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import ChameleonBadge from '@shared/ChameleonBadge';
import strings from './StartupScreen.i18n';
import { FONT_FAMILY } from '@theme/typography';

// Sizes from the design: the round chameleon, and the bar under the name.
const BADGE_SIZE = 224;
const BAR_WIDTH = 210;
const BAR_HEIGHT = 6;
// The moving part of the bar, and how long it takes to cross it once.
const SEGMENT_WIDTH = 90;
const SWEEP_DURATION_MS = 1200;

/** Props of {@link StartupScreen}. */
export interface StartupScreenProps {
    /** Why the database could not be opened, or null while it is still opening. */
    errorMessage: string | null;
    /** The chameleon's and the bar's colour; the default lime until the chosen accent is known (#435). */
    accent?: Pick<ThemeColors, 'primary' | 'primarySoft'>;
}

/**
 * What the app shows until the database, the language and the fonts are ready
 * (#243): the chameleon and a bar sweeping while it loads, or why it failed.
 * The web page draws the same screen as plain HTML before the script runs
 * (public/index.html, #301), and this one takes its place without a visible
 * change, so the two must stay alike. It has no text while loading: the fonts
 * are not loaded yet. It renders before the theme provider, whose saved
 * choice is not read yet, so it always uses the dark theme, the app's default;
 * StartupOverlay turns it to the chosen accent at the end.
 * @param props - Component props, see {@link StartupScreenProps}
 * @returns The rendered screen
 */
const StartupScreen = ({ errorMessage, accent = darkTheme }: StartupScreenProps): ReactElement => {
    const { t } = useTranslations(strings);
    const sweep = useRef(new Animated.Value(0)).current;

    // How long opening takes is not known, so the bar sweeps rather than fills.
    useEffect(() => {
        const loop = Animated.loop(Animated.timing(sweep, {
            toValue: 1,
            duration: SWEEP_DURATION_MS,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: Platform.OS !== 'web',
        }));
        loop.start();
        return () => loop.stop();
    }, [sweep]);

    const translateX = sweep.interpolate({ inputRange: [0, 1], outputRange: [-SEGMENT_WIDTH, BAR_WIDTH] });

    return (
        <View style={styles.container} testID="startup-screen">
            <ChameleonBadge size={BADGE_SIZE} scene="walking" color={accent.primary} washColor={accent.primarySoft} />
            {errorMessage !== null ? (
                <Text style={styles.errorText}>{t('databaseError', { error: errorMessage })}</Text>
            ) : (
                <View style={styles.bar} accessible accessibilityRole="progressbar" accessibilityLabel={t('initializing')}>
                    <Animated.View style={[styles.segment, { backgroundColor: accent.primary, transform: [{ translateX }] }]} />
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
        backgroundColor: darkTheme.background,
    },
    bar: {
        width: BAR_WIDTH,
        height: BAR_HEIGHT,
        borderRadius: BAR_HEIGHT / 2,
        marginTop: 26,
        overflow: 'hidden',
        backgroundColor: darkTheme.surfaceLight,
    },
    segment: {
        width: SEGMENT_WIDTH,
        height: BAR_HEIGHT,
        borderRadius: BAR_HEIGHT / 2,
    },
    errorText: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 16,
        textAlign: 'center',
        marginTop: 20,
        color: darkTheme.error,
    },
});

export default StartupScreen;
