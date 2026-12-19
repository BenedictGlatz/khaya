/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import type { DataReset } from '@core/storage/types';
import { createSettingsStyles } from '@features/settings/settingsStyles';
import type { DataActions } from '@features/settings/SettingsScreen/useDataActions';
import strings from './ResetSettings.i18n';

/** Props of {@link ResetSettings}. */
export interface ResetSettingsProps {
    /** What the buttons do. */
    actions: DataActions;
}

// From the smallest reset to the largest; each takes along what is built on its part.
const RESETS: DataReset[] = ['planner', 'dishes', 'ingredients'];
const RESET_KEYS = {
    planner: { label: 'resetPlanner', description: 'resetPlannerDescription' },
    dishes: { label: 'resetDishes', description: 'resetDishesDescription' },
    ingredients: { label: 'resetIngredients', description: 'resetIngredientsDescription' },
} as const satisfies Record<DataReset, { label: string; description: string }>;

/**
 * The reset page: empty the planner, reset the dishes or the ingredients, or
 * clear all data. Every button asks before it deletes.
 * @param props - Component props, see {@link ResetSettingsProps}
 * @returns The rendered page
 */
const ResetSettings = ({ actions }: ResetSettingsProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors);

    return (
        <View>
            <Text style={[shared.settingDescription, styles.intro]}>{t('intro')}</Text>
            {RESETS.map(part => (
                <View key={part}>
                    <TouchableOpacity
                        testID={`settings-reset-${part}`}
                        style={[shared.settingButton, styles.dangerButton]}
                        onPress={() => actions.resetPart(part)}
                    >
                        <Text style={[shared.settingButtonText, styles.dangerText]}>{t(RESET_KEYS[part].label)}</Text>
                    </TouchableOpacity>
                    <Text style={[shared.settingDescription, styles.description]}>{t(RESET_KEYS[part].description)}</Text>
                </View>
            ))}
            <TouchableOpacity
                testID="settings-clear-all-data"
                style={[shared.settingButton, styles.dangerButton, styles.clearAllButton]}
                onPress={actions.clearData}
            >
                <Text style={[shared.settingButtonText, styles.clearAllText]}>{t('clearAllData')}</Text>
            </TouchableOpacity>
            <Text style={[shared.settingDescription, styles.description]}>{t('clearAllDataDescription')}</Text>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    intro: {
        marginBottom: 20,
        paddingHorizontal: 4,
    },
    dangerButton: {
        borderWidth: 1,
        borderColor: colors.error,
    },
    dangerText: {
        color: colors.error,
    },
    // Clearing everything is the largest step: set apart, with a stronger border and text.
    clearAllButton: {
        borderWidth: 2,
        marginTop: 16,
    },
    clearAllText: {
        ...TEXT.button,
        color: colors.error,
    },
    description: {
        marginBottom: 16,
        paddingHorizontal: 16,
    },
});

export default ResetSettings;
