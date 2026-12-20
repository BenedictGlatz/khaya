/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET, PAGE_PADDING, smallSurface } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { PlusIcon } from '@shared/icons';
import { LoadIcon, SaveIcon } from '@features/diet/DietIcons';
import { ChevronRightIcon } from '@shared/icons';
import strings from './PresetMenuHome.i18n';

// The accent circle behind each entry's icon, and the rounding of an entry.
const ICON_CIRCLE = 52;
const ENTRY_RADIUS = 24;

/** Props of {@link PresetMenuHome}. */
export interface PresetMenuHomeProps {
    /** The days of the week shown, e.g. `19.12. – 25.12.`, for the save entry. */
    weekRange: string;
    onSaveWeek: () => void;
    onLoad: () => void;
    onCreate: () => void;
}

/**
 * The preset sheet's first page (#243): save this week, load a preset, or
 * build one from scratch, each an entry with an icon on the accent.
 * @param props - Component props, see {@link PresetMenuHomeProps}
 * @returns The rendered menu
 */
const PresetMenuHome = ({ weekRange, onSaveWeek, onLoad, onCreate }: PresetMenuHomeProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    const entries = [
        { key: 'save', title: t('saveCurrentWeek'), subtitle: t('saveCurrentWeekDescription', { range: weekRange }), icon: <SaveIcon color={colors.onPrimary} />, onPress: onSaveWeek },
        { key: 'load', title: t('loadPreset'), subtitle: t('loadPresetDescription'), icon: <LoadIcon color={colors.onPrimary} />, onPress: onLoad },
        { key: 'create', title: t('createNewPreset'), subtitle: t('createNewPresetDescription'), icon: <PlusIcon color={colors.onPrimary} size={22} strokeWidth={2.4} />, onPress: onCreate },
    ];

    return (
        <View style={styles.list}>
            {entries.map(({ key, title, subtitle, icon, onPress }) => (
                <TouchableOpacity key={key} style={styles.entry} onPress={onPress} activeOpacity={0.7} accessibilityRole="button" testID={`preset-menu-${key}`}>
                    <View style={styles.icon}>{icon}</View>
                    <View style={styles.text}>
                        <Text style={styles.title}>{title}</Text>
                        <Text style={styles.subtitle}>{subtitle}</Text>
                    </View>
                    <ChevronRightIcon color={colors.textSecondary} size={20} />
                </TouchableOpacity>
            ))}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    list: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 4,
        gap: 12,
    },
    entry: {
        ...smallSurface(colors),
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: MIN_TOUCH_TARGET,
        paddingVertical: 14,
        paddingLeft: 14,
        paddingRight: 16,
        borderRadius: ENTRY_RADIUS,
    },
    icon: {
        width: ICON_CIRCLE,
        height: ICON_CIRCLE,
        borderRadius: ICON_CIRCLE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary,
    },
    text: {
        flex: 1,
        gap: 2,
    },
    title: {
        ...TEXT.cardTitle,
        fontSize: 18,
        lineHeight: 22,
        color: colors.text,
    },
    subtitle: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
});

export default PresetMenuHome;
