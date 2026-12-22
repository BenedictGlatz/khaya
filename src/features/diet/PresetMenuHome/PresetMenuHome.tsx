import React from 'react';
import type { ReactElement } from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { PAGE_PADDING } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { PlusIcon } from '@shared/icons';
import { LoadIcon, SaveIcon } from '@features/diet/DietIcons';
import SheetEntry from '@shared/SheetEntry';
import strings from './PresetMenuHome.i18n';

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

    const entries = [
        { key: 'save', title: t('saveCurrentWeek'), subtitle: t('saveCurrentWeekDescription', { range: weekRange }), icon: <SaveIcon color={colors.onPrimary} />, onPress: onSaveWeek },
        { key: 'load', title: t('loadPreset'), subtitle: t('loadPresetDescription'), icon: <LoadIcon color={colors.onPrimary} />, onPress: onLoad },
        { key: 'create', title: t('createNewPreset'), subtitle: t('createNewPresetDescription'), icon: <PlusIcon color={colors.onPrimary} size={22} strokeWidth={2.4} />, onPress: onCreate },
    ];

    return (
        <View style={styles.list}>
            {entries.map(({ key, ...entry }) => <SheetEntry key={key} {...entry} testID={`preset-menu-${key}`} />)}
        </View>
    );
};

const styles = StyleSheet.create({
    list: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 4,
        gap: 12,
    },
});

export default PresetMenuHome;
