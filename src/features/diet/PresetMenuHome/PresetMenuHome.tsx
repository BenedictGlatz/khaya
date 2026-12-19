/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { PRESET_ACTION_COLORS } from '@theme/colors';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import { LoadIcon, PlusCircleIcon, SaveIcon } from '@features/diet/DietIcons';
import type { DietIconProps } from '@features/diet/DietIcons';
import { createPresetStyles } from '@features/diet/presetStyles';
import strings from './PresetMenuHome.i18n';
import { FONT_FAMILY } from '@theme/typography';

// Alpha suffix for the tinted square behind each entry's icon.
const ICON_TINT_ALPHA = '20';

/** Props of {@link PresetMenuHome}. */
export interface PresetMenuHomeProps {
    /** How many presets are saved. */
    presetCount: number;
    onSaveWeek: () => void;
    onLoad: () => void;
    onCreate: () => void;
}

/**
 * The preset dialog's first page: save this week, load a preset, or build one from scratch.
 * @param props - Component props, see {@link PresetMenuHomeProps}
 * @returns The rendered menu
 */
const PresetMenuHome = ({ presetCount, onSaveWeek, onLoad, onCreate }: PresetMenuHomeProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createPresetStyles(colors);
    const styles = createStyles(colors);

    const entries: { key: string; title: string; subtitle: string; color: string; Icon: (props: DietIconProps) => ReactElement; onPress: () => void }[] = [
        { key: 'save', title: t('saveCurrentWeek'), subtitle: t('saveCurrentWeekDescription'), color: colors.primaryText, Icon: SaveIcon, onPress: onSaveWeek },
        {
            key: 'load',
            title: t('loadPreset'),
            subtitle: presetCount > 0 ? t('presetsSaved', { count: presetCount }) : t('noPresetsSavedYet'),
            color: PRESET_ACTION_COLORS.load,
            Icon: LoadIcon,
            onPress: onLoad,
        },
        { key: 'create', title: t('createNewPreset'), subtitle: t('createNewPresetDescription'), color: PRESET_ACTION_COLORS.create, Icon: PlusCircleIcon, onPress: onCreate },
    ];

    return (
        <View>
            <Text style={shared.title}>{t('weekPresets')}</Text>
            {entries.map(({ key, title, subtitle, color, Icon, onPress }) => (
                <TouchableOpacity key={key} style={styles.entry} onPress={onPress} activeOpacity={0.7} accessibilityRole="button" testID={`preset-menu-${key}`}>
                    <View style={[styles.iconWrap, { backgroundColor: color + ICON_TINT_ALPHA }]}>
                        <Icon color={color} />
                    </View>
                    <View style={styles.text}>
                        <Text style={styles.entryTitle}>{title}</Text>
                        <Text style={styles.entrySubtitle}>{subtitle}</Text>
                    </View>
                </TouchableOpacity>
            ))}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    entry: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        borderRadius: 14,
        marginBottom: 10,
        gap: 14,
        backgroundColor: colors.surface,
    },
    iconWrap: {
        width: 44,
        height: 44,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    text: {
        flex: 1,
    },
    entryTitle: {
        fontSize: 15,
        fontFamily: FONT_FAMILY.body700,
        color: colors.text,
    },
    entrySubtitle: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 12,
        marginTop: 2,
        color: colors.textSecondary,
    },
});

export default PresetMenuHome;
