/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Button from '@shared/Button';
import ChameleonBadge from '@shared/ChameleonBadge';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import type { RootScreenProps } from '@navigation/types';
import strings from './WelcomeScreen.i18n';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { PAGE_PADDING } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import TopFade from '@shared/TopFade';

// The design's big round chameleon.
const BADGE_SIZE = 224;

/**
 * The first screen a new user sees (#243): the chameleon, the app's name and
 * what it is for, and the button that starts setting up the profile.
 * @param props - Screen props from the navigator
 * @returns Rendered welcome screen
 */
const WelcomeScreen = ({ navigation }: RootScreenProps<'Welcome'>): ReactElement => {
    const { t } = useTranslations(strings);
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);

    return (
        <SafeAreaView testID="screen-welcome" style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <View style={styles.content}>
                <ChameleonBadge size={BADGE_SIZE} scene="front" color={colors.primary} washColor={colors.primarySoft} />
                <Text style={styles.title} accessibilityRole="header">{t('appName')}</Text>
                <Text style={styles.tagline}>{t('tagline1')}</Text>
                <Text style={styles.tagline}>{t('tagline2')}</Text>
                <Text style={styles.subtitle}>{t('subtitle')}</Text>
            </View>

            <View style={styles.footer}>
                <Button title={t('getStarted')} onPress={() => navigation.navigate('ProfileSetup')} testID="welcome-get-started" />
            </View>
            {/* Content scrolled up fades out under the status bar; drawn by the screen, so it moves with a swipe. */}
            <TopFade />
        </SafeAreaView>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: {
        flex: 1,
        paddingTop: TOP_FADE_HEIGHT,
        backgroundColor: colors.background,
    },
    content: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: PAGE_PADDING + 12,
    },
    title: {
        ...TEXT.bigNumber,
        color: colors.text,
        marginTop: 36,
        marginBottom: 10,
        textAlign: 'center',
    },
    tagline: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 24,
        lineHeight: 30,
        color: colors.primaryText,
        textAlign: 'center',
    },
    subtitle: {
        ...TEXT.secondary,
        fontSize: 15,
        lineHeight: 22,
        color: colors.textSecondary,
        textAlign: 'center',
        marginTop: 20,
    },
    footer: {
        paddingHorizontal: PAGE_PADDING,
        paddingBottom: 16,
    },
});

export default WelcomeScreen;
