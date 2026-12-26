/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { MuscleFocus } from '@core/training';
import SegmentedControl from '@shared/SegmentedControl';
import SettingHint from '@shared/SettingHint';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './FocusPicker.i18n';

/** Props of {@link FocusPicker}. */
export interface FocusPickerProps {
    focus: MuscleFocus | undefined;
    /** Called with the new focus, undefined for a muscle like the others. */
    onChange: (focus: MuscleFocus | undefined) => void;
}

/**
 * Whether a muscle is a weak point, a strong one or like the others, with what that means for its sets.
 * @param props - Component props, see {@link FocusPickerProps}
 * @returns The choice
 */
const FocusPicker = ({ focus, onChange }: FocusPickerProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    return (
        <View style={styles.box}>
            <SegmentedControl<MuscleFocus | 'normal'>
                options={[
                    { value: 'weak', label: t('weak'), testID: 'focus-weak' },
                    { value: 'normal', label: t('normal'), testID: 'focus-normal' },
                    { value: 'strong', label: t('strong'), testID: 'focus-strong' },
                ]}
                selected={focus ?? 'normal'}
                onSelect={value => onChange(value === 'normal' ? undefined : value)}
                stretch
                isLarge
            />
            {focus ? <SettingHint style={styles.hint}>{t(`${focus}Hint`)}</SettingHint> : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    box: { gap: 8 },
    hint: { ...TEXT.label, paddingHorizontal: 4, color: colors.textSecondary },
});

export default FocusPicker;
