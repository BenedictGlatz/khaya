/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle } from 'react-native-svg';
import Button from '@shared/Button';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import type { RootScreenProps } from '@navigation/types';
import strings from './WelcomeScreen.i18n';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { FONT_FAMILY } from '@theme/typography';

// Leaf/sprout mark shown above the app name, in the theme's colors.
const Logo = ({ colors }: { colors: ThemeColors }): ReactElement => (
    <View style={styles.logoContainer}>
        <Svg width="60" height="60" viewBox="0 0 60 60" fill="none">
            {/* Leaf shape */}
            <Path
                d="M30 10C30 10 15 20 15 35C15 45 22 52 30 52C38 52 45 45 45 35C45 20 30 10 30 10Z"
                fill={colors.primary}
            />
            {/* Stem, cut out of the leaf in the page colour */}
            <Path
                d="M30 35C30 35 25 30 22 25"
                stroke={colors.background}
                strokeWidth="3"
                strokeLinecap="round"
            />
            <Circle cx="30" cy="35" r="3" fill={colors.background} />
        </Svg>
    </View>
);

/**
 * Welcome screen with app branding and get-started navigation.
 * @param props - Screen props from the navigator
 * @returns Rendered welcome screen
 */
const WelcomeScreen = ({ navigation }: RootScreenProps<'Welcome'>): ReactElement => {
    const { t } = useTranslations(strings);
    const { colors, isDarkMode } = useTheme();
    const themedStyles = createStyles(colors);

    const handleGetStarted = () => {
        navigation.navigate('ProfileSetup');
    };

    return (
        <SafeAreaView testID="screen-welcome" style={themedStyles.container}>
            <StatusBar
                barStyle={isDarkMode ? 'light-content' : 'dark-content'}
                backgroundColor={colors.background}
            />

            <View style={styles.content}>
                {/* Logo and Title */}
                <View style={styles.header}>
                    <Logo colors={colors} />
                    <Text style={themedStyles.title}>{t('title1')}</Text>
                    <Text style={themedStyles.title}>{t('title2')}</Text>
                </View>

                {/* Tagline */}
                <View style={styles.tagline}>
                    <Text style={themedStyles.taglineTitle}>{t('tagline1')}</Text>
                    <Text style={themedStyles.taglineTitle}>{t('tagline2')}</Text>
                    <Text style={themedStyles.taglineSubtitle}>
                        {t('subtitle')}
                    </Text>
                </View>

                {/* Buttons */}
                <View style={styles.buttons}>
                    <Button
                        title={t('getStarted')}
                        onPress={handleGetStarted}
                        variant="primary"
                        testID="welcome-get-started"
                    />
                </View>
            </View>
        </SafeAreaView>
    );
};

// Layout only — nothing here depends on the theme, so it is built once.
const styles = StyleSheet.create({
    content: {
        flex: 1,
        paddingHorizontal: 32,
        justifyContent: 'center',
    },
    header: {
        marginBottom: 60,
    },
    logoContainer: {
        marginBottom: 24,
    },
    tagline: {
        marginBottom: 60,
    },
    buttons: {
        width: '100%',
    },
});

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: {
        flex: 1,
        paddingTop: TOP_FADE_HEIGHT,
        backgroundColor: colors.background,
    },
    title: {
        fontSize: 40,
        fontFamily: FONT_FAMILY.display700,
        color: colors.text,
        lineHeight: 48,
    },
    taglineTitle: {
        fontSize: 24,
        fontFamily: FONT_FAMILY.display600,
        color: colors.primaryText,
        lineHeight: 32,
    },
    taglineSubtitle: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 14,
        color: colors.textSecondary,
        marginTop: 12,
        lineHeight: 20,
    },
});

export default WelcomeScreen;
