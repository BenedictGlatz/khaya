/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import { TrashIcon } from '@shared/icons';
import SettingsRow from '@features/settings/SettingsRow';
import { settingsPageStyles } from '@features/settings/settingsStyles';
import type { DataReset } from '@core/storage/types';
import type { DataActions } from '@features/settings/SettingsScreen/useDataActions';
import strings from './ResetSettings.i18n';

const ICON_SIZE = 20;

/** Props of {@link ResetSettings}. */
export interface ResetSettingsProps {
    /** What the rows do. */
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
 * The reset page (#243): empty the planner, reset the dishes or the
 * ingredients, each a red row in one card, and clearing all data in a card of
 * its own. Every row asks before it deletes.
 * @param props - Component props, see {@link ResetSettingsProps}
 * @returns The rendered page
 */
const ResetSettings = ({ actions }: ResetSettingsProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const trash = <TrashIcon color={colors.errorText} size={ICON_SIZE} />;

    return (
        <View>
            <Text style={styles.intro}>{t('intro')}</Text>
            <Card style={[settingsPageStyles.rowsCard, styles.card]}>
                {RESETS.map((part, index) => (
                    <SettingsRow
                        key={part}
                        testID={`settings-reset-${part}`}
                        icon={trash}
                        title={t(RESET_KEYS[part].label)}
                        hint={t(RESET_KEYS[part].description)}
                        onPress={() => actions.resetPart(part)}
                        danger
                        divided={index > 0}
                    />
                ))}
            </Card>
            {/* Clearing everything is the largest step, so it stands apart. */}
            <Card style={settingsPageStyles.rowsCard}>
                <SettingsRow
                    testID="settings-clear-all-data"
                    icon={trash}
                    title={t('clearAllData')}
                    hint={t('clearAllDataDescription')}
                    onPress={actions.clearData}
                    danger
                />
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    intro: {
        ...TEXT.secondary,
        color: colors.textSecondary,
        marginBottom: 16,
    },
    card: {
        marginBottom: 18,
    },
});

export default ResetSettings;
