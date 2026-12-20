/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import InputField from '@shared/InputField';
import Button from '@shared/Button';
import strings from './SavePresetPage.i18n';

// Room between the field and the button, as in the design.
const ROOM_ABOVE_BUTTON = 48;

/** Props of {@link SavePresetPage}. */
export interface SavePresetPageProps {
    isBusy: boolean;
    /** Called with the trimmed name. */
    onSave: (name: string) => void;
}

/**
 * Names the displayed week and saves it as a preset (#243).
 * @param props - Component props, see {@link SavePresetPageProps}
 * @returns The rendered page
 */
const SavePresetPage = ({ isBusy, onSave }: SavePresetPageProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [name, setName] = useState('');
    const canSave = name.trim() !== '' && !isBusy;

    return (
        <View style={styles.page}>
            <Text style={styles.intro}>{t('subtitle')}</Text>
            <InputField
                label={t('nameLabel')}
                value={name}
                onChangeText={setName}
                placeholder={t('placeholder')}
                autoFocus
                testID="preset-name"
            />
            <Button
                title={isBusy ? t('saving') : t('savePreset')}
                onPress={() => onSave(name.trim())}
                disabled={!canSave}
                style={styles.button}
                testID="preset-save"
            />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    page: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 4,
    },
    intro: {
        ...TEXT.secondary,
        fontSize: 15,
        lineHeight: 22,
        marginBottom: 18,
        color: colors.textSecondary,
    },
    button: {
        marginTop: ROOM_ABOVE_BUTTON,
    },
});

export default SavePresetPage;
