/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET, PAGE_PADDING, smallSurface } from '@theme/surfaces';
import type { WeekPreset } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import { TrashIcon } from '@shared/icons';
import EmptyState from '@shared/EmptyState';
import { LayersIcon } from '@features/diet/DietIcons';
import { presetSize } from '@features/diet/presetDraft';
import strings from './LoadPresetPage.i18n';

// The faint accent circle behind each preset's icon, and the list card's rounding.
const ICON_CIRCLE = 44;
const LIST_RADIUS = 24;
const ROW_HEIGHT = 64;

/** Props of {@link LoadPresetPage}. */
export interface LoadPresetPageProps {
    presets: WeekPreset[];
    onLoad: (preset: WeekPreset) => void;
    onDelete: (preset: WeekPreset) => void;
}

/**
 * The saved presets in one card (#243), each with its size; a tap loads one
 * into the displayed week, the bin deletes it. With none saved yet, the
 * chameleon says how to get one.
 * @param props - Component props, see {@link LoadPresetPageProps}
 * @returns The rendered page
 */
const LoadPresetPage = ({ presets, onLoad, onDelete }: LoadPresetPageProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    if (presets.length === 0) {
        return (
            <View style={styles.page}>
                <EmptyState bare scene="sleeping" title={t('noPresetsTitle')} message={t('noPresetsMessage')} />
            </View>
        );
    }

    return (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
            <View style={styles.list}>
                {presets.map((preset, index) => {
                    const size = presetSize(preset.days);
                    return (
                        <View key={preset.id} style={[styles.row, index > 0 && styles.divider]}>
                            <TouchableOpacity
                                style={styles.info}
                                onPress={() => onLoad(preset)}
                                activeOpacity={0.7}
                                accessibilityRole="button"
                                testID={`preset-load-${preset.id}`}
                            >
                                <View style={styles.icon}>
                                    <LayersIcon color={colors.primaryText} />
                                </View>
                                <View style={styles.text}>
                                    <Text style={styles.name}>{preset.name}</Text>
                                    <Text style={styles.meta}>{t('days', { count: size.days })} • {t('dishes', { count: size.dishes })}</Text>
                                </View>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.delete}
                                onPress={() => onDelete(preset)}
                                accessibilityRole="button"
                                accessibilityLabel={t('deletePreset', { name: preset.name })}
                                testID={`preset-delete-${preset.id}`}
                            >
                                <TrashIcon color={colors.textMuted} size={20} />
                            </TouchableOpacity>
                        </View>
                    );
                })}
            </View>
        </ScrollView>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    scroll: {
        flexGrow: 0,
    },
    page: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 4,
        paddingBottom: 8,
    },
    list: {
        ...smallSurface(colors),
        borderRadius: LIST_RADIUS,
        paddingHorizontal: 14,
        paddingVertical: 4,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: ROW_HEIGHT,
    },
    divider: {
        borderTopWidth: 1.5,
        borderTopColor: colors.line,
    },
    info: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 10,
    },
    icon: {
        width: ICON_CIRCLE,
        height: ICON_CIRCLE,
        borderRadius: ICON_CIRCLE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primarySoft,
    },
    text: {
        flex: 1,
    },
    name: {
        ...TEXT.listItem,
        color: colors.text,
    },
    meta: {
        ...TEXT.label,
        fontSize: 13.5,
        color: colors.textSecondary,
    },
    delete: {
        width: MIN_TOUCH_TARGET,
        height: MIN_TOUCH_TARGET,
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default LoadPresetPage;
