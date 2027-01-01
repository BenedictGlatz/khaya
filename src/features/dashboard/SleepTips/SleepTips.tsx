/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ISODate } from '@core/storage/types';
import { fromLocalISODate } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import StudyNote from '@shared/StudyNote';
import { useSettingInfo } from '@shared/useSettingInfo';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './SleepTips.i18n';

// October to March, when a morning is often too dark for daylight.
const LAMP_MONTHS: readonly number[] = [10, 11, 12, 1, 2, 3];

/**
 * One line on light and sleep under the sleep card, and its tips on a tap (#578). It gives no points, as the study is about light in
 * general. Like the other explanations it goes with the hints in the settings.
 * @param props - Component props
 * @param props.today - Today, for the tip of the dark months
 * @returns The line, or nothing while the hints are off
 */
const SleepTips = ({ today }: { today: ISODate }): ReactElement | null => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { hints } = useSettingInfo();
    const [isOpen, setIsOpen] = useState(false);
    if (!hints) return null;
    const hasLamp = LAMP_MONTHS.includes(fromLocalISODate(today).getMonth() + 1);
    const tip = (text: string): ReactElement => (
        <View style={styles.tip}>
            <View style={styles.dot} />
            <Text style={styles.text}>{text}</Text>
        </View>
    );
    return (
        <View style={styles.container}>
            <Pressable style={styles.row} onPress={() => setIsOpen(!isOpen)} accessibilityRole="button" accessibilityState={{ expanded: isOpen }} testID="sleep-tips">
                <Text style={styles.text}>{t('line')}</Text>
                <Text style={styles.action}>{t(isOpen ? 'hide' : 'show')}</Text>
            </Pressable>
            {isOpen ? (
                <View style={styles.tips} testID="sleep-tips-open">
                    {tip(t('dark'))}
                    {tip(t('walk'))}
                    {hasLamp ? tip(t('lamp')) : null}
                    <StudyNote topic="light" />
                </View>
            ) : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { borderTopWidth: 1.5, borderTopColor: colors.line, paddingTop: 12, gap: 10 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    text: { ...TEXT.label, color: colors.textSecondary, flex: 1 },
    action: { ...TEXT.label, color: colors.primaryText },
    tips: { gap: 8 },
    tip: { flexDirection: 'row', gap: 10 },
    dot: { width: 5, height: 5, borderRadius: 3, marginTop: 7, backgroundColor: colors.textMuted },
});

export default SleepTips;
