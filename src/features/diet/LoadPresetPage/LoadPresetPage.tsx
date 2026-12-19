/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { WeekPreset } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import { TrashIcon } from '@shared/icons';
import PresetPageHeader from '@features/diet/PresetPageHeader';
import { createPresetStyles } from '@features/diet/presetStyles';
import { presetSize } from '@features/diet/presetDraft';
import strings from './LoadPresetPage.i18n';
import { FONT_FAMILY } from '@theme/typography';

/** Props of {@link LoadPresetPage}. */
export interface LoadPresetPageProps {
    presets: WeekPreset[];
    onBack: () => void;
    onLoad: (preset: WeekPreset) => void;
    onDelete: (preset: WeekPreset) => void;
}

/**
 * Lists the saved presets with their size; tapping one loads it into the
 * displayed week, the bin deletes it.
 * @param props - Component props, see {@link LoadPresetPageProps}
 * @returns The rendered page
 */
const LoadPresetPage = ({ presets, onBack, onLoad, onDelete }: LoadPresetPageProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createPresetStyles(colors);
    const styles = createStyles(colors);

    return (
        <View style={styles.page}>
            <PresetPageHeader title={t('title')} onBack={onBack} />
            {presets.length === 0 ? (
                <View style={shared.emptyState}>
                    <Text style={shared.emptyText}>{t('noPresetsSavedLong')}</Text>
                </View>
            ) : (
                <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
                    {presets.map(preset => {
                        const size = presetSize(preset.days);
                        return (
                            <View key={preset.id} style={styles.card}>
                                <TouchableOpacity style={styles.info} onPress={() => onLoad(preset)} activeOpacity={0.7} accessibilityRole="button">
                                    <Text style={styles.name}>{preset.name}</Text>
                                    <Text style={styles.meta}>{t('presetMeta', { days: size.days, dishes: size.dishes })}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.delete}
                                    onPress={() => onDelete(preset)}
                                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                    accessibilityRole="button"
                                    accessibilityLabel={t('common:delete')}
                                >
                                    <TrashIcon color={colors.textMuted} size={20} />
                                </TouchableOpacity>
                            </View>
                        );
                    })}
                </ScrollView>
            )}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    page: {
        maxHeight: 500,
    },
    list: {
        maxHeight: 380,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        borderRadius: 12,
        marginBottom: 8,
        backgroundColor: colors.surface,
    },
    info: {
        flex: 1,
    },
    name: {
        fontSize: 15,
        fontFamily: FONT_FAMILY.body700,
        color: colors.text,
    },
    meta: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 12,
        marginTop: 2,
        color: colors.textSecondary,
    },
    delete: {
        padding: 8,
    },
});

export default LoadPresetPage;
