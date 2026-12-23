import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { MAX_SAVED_REFEED_DAYS, REFEED_DAYS_EARNED, REFEED_EARN_CUT_DAYS } from '@core/constants';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import SettingHint from '@shared/SettingHint';
import StudyNote from '@shared/StudyNote';
import { createSettingsStyles, settingsPageStyles } from '@features/settings/settingsStyles';
import strings from './RefeedSection.i18n';

/** Props of {@link RefeedSection}. */
export interface RefeedSectionProps {
    isOn: boolean;
    onChange: (isOn: boolean) => void;
}

/**
 * Switches the refeed days of a cut on (#446), with the rule and what studies say.
 * @param props - Component props, see {@link RefeedSectionProps}
 * @returns The section
 */
const RefeedSection = ({ isOn, onChange }: RefeedSectionProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);

    return (
        <View style={settingsPageStyles.section}>
            <SectionHeader title={t('title')} />
            <Card style={styles.card}>
                <View style={styles.line}>
                    <Text style={[shared.cardRowTitle, styles.grow]}>{t('on')}</Text>
                    <Switch
                        value={isOn}
                        onValueChange={onChange}
                        trackColor={{ false: colors.switchTrack, true: colors.primary }}
                        thumbColor={colors.switchThumb}
                        {...{ activeThumbColor: colors.switchThumb }}
                        accessibilityLabel={t('on')}
                        testID="refeed-on"
                    />
                </View>
                <SettingHint style={shared.cardRowHint}>
                    {t('description', { cutDays: REFEED_EARN_CUT_DAYS, earned: REFEED_DAYS_EARNED, max: MAX_SAVED_REFEED_DAYS })}
                </SettingHint>
                <SettingHint style={shared.cardRowHint}>{t('advice')}</SettingHint>
                <StudyNote topic="refeed" />
            </Card>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        gap: 10,
    },
    line: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    grow: {
        flex: 1,
    },
});

export default RefeedSection;
