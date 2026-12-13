import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import common from '@i18n/common.i18n';
import { BackIcon } from '@features/diet/DietIcons';
import { createPresetStyles } from '@features/diet/presetStyles';

/** Props of {@link PresetPageHeader}. */
export interface PresetPageHeaderProps {
    title: string;
    onBack: () => void;
}

/**
 * A page title of the preset dialog, with a button back to its menu.
 * @param props - Component props, see {@link PresetPageHeaderProps}
 * @returns The rendered header
 */
const PresetPageHeader = ({ title, onBack }: PresetPageHeaderProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(common);
    const shared = createPresetStyles(colors);

    return (
        <View style={styles.row}>
            <TouchableOpacity onPress={onBack} style={styles.back} accessibilityRole="button" accessibilityLabel={t('common:back')}>
                <BackIcon color={colors.text} />
            </TouchableOpacity>
            <Text style={[shared.title, styles.title]}>{title}</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 8,
    },
    back: {
        padding: 4,
    },
    title: {
        flex: 1,
        marginBottom: 0,
    },
});

export default PresetPageHeader;
