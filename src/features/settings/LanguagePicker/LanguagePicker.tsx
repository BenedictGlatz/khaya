/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import i18n, { LANGUAGE_STORAGE_KEY, SUPPORTED_LANGUAGES } from '@i18n/i18n';
import type { SupportedLanguage } from '@i18n/i18n';
import { createSettingsStyles } from '@features/settings/settingsStyles';
import strings from './LanguagePicker.i18n';
import SettingHint from '@shared/SettingHint';

// The design's pill buttons.
const PILL_HEIGHT = 44;

// Switches the app's language and remembers the choice for the next start.
const chooseLanguage = async (language: SupportedLanguage): Promise<void> => {
    await i18n.changeLanguage(language);
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
};

/**
 * The language, as a row of a settings card (#243): its name, a line on what
 * it does, and a pill per supported language, the current one filled.
 * @returns The rendered picker
 */
const LanguagePicker = (): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t, language: currentLanguage } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors);

    return (
        <View style={shared.cardRow}>
            <Text style={shared.cardRowTitle}>{t('label')}</Text>
            <SettingHint style={shared.cardRowHint}>{t('description')}</SettingHint>
            <View style={styles.pills}>
                {SUPPORTED_LANGUAGES.map(language => {
                    const isSelected = currentLanguage === language;
                    return (
                        <TouchableOpacity
                            key={language}
                            style={[styles.pill, isSelected ? styles.pillSelected : null]}
                            onPress={() => { void chooseLanguage(language); }}
                            accessibilityRole="button"
                            accessibilityState={{ selected: isSelected }}
                            testID={`language-${language}`}
                        >
                            <Text style={[styles.pillText, isSelected ? styles.pillTextSelected : null]}>{t(language)}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    pills: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 12,
    },
    pill: {
        height: PILL_HEIGHT,
        paddingHorizontal: 22,
        borderRadius: PILL_HEIGHT / 2,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceLight,
        justifyContent: 'center',
    },
    pillSelected: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    pillText: {
        ...TEXT.link,
        color: colors.text,
    },
    pillTextSelected: {
        color: colors.onPrimary,
    },
});

export default LanguagePicker;
