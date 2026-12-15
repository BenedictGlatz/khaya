import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { SaveIcon } from '@features/diet/DietIcons';
import PresetPageHeader from '@features/diet/PresetPageHeader';
import { createPresetStyles } from '@features/diet/presetStyles';
import strings from './SavePresetPage.i18n';

/** Props of {@link SavePresetPage}. */
export interface SavePresetPageProps {
    isBusy: boolean;
    onBack: () => void;
    /** Called with the trimmed name. */
    onSave: (name: string) => void;
}

/**
 * Names the displayed week and saves it as a preset.
 * @param props - Component props, see {@link SavePresetPageProps}
 * @returns The rendered page
 */
const SavePresetPage = ({ isBusy, onBack, onSave }: SavePresetPageProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createPresetStyles(colors);
    const [name, setName] = useState('');
    const canSave = name.trim() !== '' && !isBusy;

    return (
        <View>
            <PresetPageHeader title={t('title')} onBack={onBack} />
            <Text style={shared.subtitle}>{t('subtitle')}</Text>
            <TextInput
                style={shared.input}
                value={name}
                onChangeText={setName}
                placeholder={t('placeholder')}
                placeholderTextColor={colors.textMuted}
                autoFocus
                accessibilityLabel={t('title')}
                testID="preset-name"
            />
            <TouchableOpacity
                style={[shared.primaryButton, canSave ? null : shared.primaryButtonDisabled]}
                onPress={() => onSave(name.trim())}
                testID="preset-save"
                disabled={!canSave}
                activeOpacity={0.8}
                accessibilityRole="button"
            >
                <SaveIcon color={colors.onPrimary} />
                <Text style={shared.primaryButtonText}>{isBusy ? t('saving') : t('savePreset')}</Text>
            </TouchableOpacity>
        </View>
    );
};

export default SavePresetPage;
