/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import i18n, { LANGUAGE_STORAGE_KEY, SUPPORTED_LANGUAGES } from '@i18n/i18n';
import type { SupportedLanguage } from '@i18n/i18n';
import { useTranslations } from '@i18n/useTranslations';
import { createSettingsStyles } from '@features/settings/settingsStyles';
import strings from './LanguagePicker.i18n';

// Switches the app's language and remembers the choice for the next start.
const chooseLanguage = async (language: SupportedLanguage): Promise<void> => {
    await i18n.changeLanguage(language);
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
};

/**
 * The language card and one button per supported language, the current one outlined.
 * @returns The rendered picker
 */
const LanguagePicker = (): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t, language: currentLanguage } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors);

    return (
        <>
            <View style={shared.settingItem}>
                <View style={shared.settingText}>
                    <Text style={shared.settingLabel}>{t('label')}</Text>
                    <Text style={shared.settingDescription}>{t('description')}</Text>
                </View>
            </View>
            <View style={styles.buttonRow}>
                {SUPPORTED_LANGUAGES.map(language => {
                    const isSelected = currentLanguage === language;
                    return (
                        <TouchableOpacity
                            key={language}
                            style={[shared.settingItem, styles.languageButton, isSelected ? styles.languageButtonSelected : null]}
                            onPress={() => { void chooseLanguage(language); }}
                            accessibilityRole="button"
                            accessibilityState={{ selected: isSelected }}
                            testID={`language-${language}`}
                        >
                            <Text style={[shared.settingLabel, styles.languageText]}>{t(language)}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    buttonRow: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 8,
    },
    languageButton: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'transparent',
    },
    languageButtonSelected: {
        borderColor: colors.primary,
    },
    languageText: {
        textAlign: 'center',
    },
});

export default LanguagePicker;
