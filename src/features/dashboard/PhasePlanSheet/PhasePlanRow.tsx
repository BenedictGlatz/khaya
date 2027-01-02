/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { formatDayMonthYear } from '@core/utils/dates';
import { phaseRemainder } from '@core/utils/phaseDates';
import phaseNames from '@features/dashboard/phaseNames.i18n';
import type { PhasePlanRow as Row } from '@features/dashboard/phasePlanRows';
import { useTranslations } from '@i18n/useTranslations';
import { ChevronRightIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_RADIUS, smallSurface } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import strings from './PhasePlanSheet.i18n';

const ARROW_SIZE = 20;
const ROW_HEIGHT = 64;

/** Props of {@link PhasePlanRow}. */
export interface PhasePlanRowProps {
    row: Row;
    onPress: () => void;
}

/**
 * One phase of the plan: until when it runs, the weight to expect then and its calories. A tap opens its sheet. The running
 * phase has the accent's rim.
 * @param props - Component props, see {@link PhasePlanRowProps}
 * @returns The row
 */
const PhasePlanRow = ({ row, onPress }: PhasePlanRowProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const { t: tPhase } = useTranslations(phaseNames);
    const date = formatDayMonthYear(row.end);
    const isRunning = row.index === null;

    let until = t('until', { date });
    if (isRunning) {
        const remainder = phaseRemainder({ start: row.start, end: row.end }, new Date());
        if (remainder.kind === 'notStarted') until = t('runsFromTo', { start: formatDayMonthYear(row.start), end: date });
        else until = t(remainder.kind === 'over' ? 'overSince' : 'runsUntil', { date });
    } else if (row.endWeight !== null) {
        until = t('untilWithWeight', { date, weight: row.endWeight.toLocaleString(language, { maximumFractionDigits: 0 }) });
    }
    const name = isRunning ? 'running' : String(row.index);
    return (
        <TouchableOpacity style={[styles.row, isRunning ? styles.running : null]} onPress={onPress} activeOpacity={0.7} accessibilityRole="button" testID={`phase-plan-${name}`}>
            <View style={styles.texts}>
                <Text style={styles.name}>{tPhase(row.phase)}</Text>
                <Text style={styles.until} testID={`phase-plan-until-${name}`}>{until}</Text>
            </View>
            {row.calories === null ? null : (
                <Text style={styles.calories} testID={`phase-plan-calories-${name}`}>{t('kcal', { calories: row.calories.toLocaleString(language) })}</Text>
            )}
            <ChevronRightIcon color={colors.textMuted} size={ARROW_SIZE} />
        </TouchableOpacity>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        ...smallSurface(colors),
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        minHeight: ROW_HEIGHT,
        borderRadius: LIST_ITEM_RADIUS,
        paddingVertical: 10,
        paddingLeft: 14,
        paddingRight: 10,
    },
    running: {
        borderColor: colors.primary,
    },
    texts: {
        flex: 1,
    },
    name: {
        ...TEXT.listItem,
        color: colors.text,
    },
    until: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    calories: {
        ...TEXT.link,
        color: colors.text,
    },
});

export default PhasePlanRow;
