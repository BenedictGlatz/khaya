/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MAX_TENTHS_WITHOUT_ENTRIES, TENTHS_PER_POINT } from '@core/constants/dayScore';
import { mostOpen, wholeParts } from '@core/score';
import type { LossReason, PartPoints } from '@core/score';
import { useTranslations } from '@i18n/useTranslations';
import ProgressBar from '@shared/ProgressBar';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './PointParts.i18n';

/** Props of {@link PointParts}. */
export interface PointPartsProps {
    parts: readonly PartPoints[];
    /** What was credited in the end; less than the parts give when smoking, alcohol or a day without an entry took some. */
    credited: number;
    /** Why some did not count; without it the possible reasons are named, as for a whole month. */
    reason?: LossReason;
    testID?: string;
}

/**
 * Where points come from and where some are still open (#563): each part with its points, the most it could give and a bar.
 * @param props - Component props, see {@link PointPartsProps}
 * @returns The parts
 */
const PointParts = ({ parts, credited, reason, testID }: PointPartsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const number = (value: number): string => value.toLocaleString(language);
    const whole = wholeParts(parts);
    const open = mostOpen(whole);
    const lost = whole.reduce((sum, { points }) => sum + points, 0) - credited;
    return (
        <View style={styles.container} testID={testID}>
            <Text style={styles.open} testID="points-open">{open ? t('mostOpen', { part: t(open.key), count: open.max - open.points }) : t('allReached')}</Text>
            <View style={styles.list}>
                {whole.map(({ key, points, max }) => (
                    <View
                        key={key} accessible testID={`points-part-${key}`}
                        accessibilityLabel={`${t(key)}: ${t('ofMax', { points: number(points), max: number(max) })}`}
                    >
                        <View style={styles.row}>
                            <Text style={styles.name} numberOfLines={1}>{t(key)}</Text>
                            <Text style={styles.value}>{t('ofMax', { points: number(points), max: number(max) })}</Text>
                        </View>
                        <ProgressBar progress={max > 0 ? points / max : 0} />
                    </View>
                ))}
            </View>
            {/* Two roundings can differ by one without anything being lost. */}
            {lost > 1 ? <Text style={styles.note} testID="points-lost">{t(reason ?? 'lost', { count: lost, most: MAX_TENTHS_WITHOUT_ENTRIES / TENTHS_PER_POINT })}</Text> : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { gap: 12 },
    open: { ...TEXT.label, color: colors.text },
    list: { gap: 16 },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 6, marginBottom: 6 },
    name: { ...TEXT.listItem, color: colors.text },
    value: { ...TEXT.label, color: colors.textSecondary },
    note: { ...TEXT.label, color: colors.textSecondary },
});

export default PointParts;
