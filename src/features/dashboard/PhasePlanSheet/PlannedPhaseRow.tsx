/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PLANNED_WEEKS_LIMITS } from '@core/calculations';
import type { DatedPhase } from '@core/calculations';
import { formatDayMonthYear } from '@core/utils/dates';
import phaseNames from '@features/dashboard/phaseNames.i18n';
import { useTranslations } from '@i18n/useTranslations';
import IconButton from '@shared/IconButton';
import Stepper from '@shared/Stepper';
import { ChevronDownIcon, TrashIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_RADIUS, smallSurface } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import strings from './PhasePlanSheet.i18n';

const ICON_SIZE = 18;

/** Props of {@link PlannedPhaseRow}. */
export interface PlannedPhaseRowProps {
    entry: DatedPhase;
    /** Its place in the plan, from 0, and how many there are. */
    index: number;
    count: number;
    /** The weight to expect at its end in kg, or null when unknown. */
    weightAtEnd: number | null;
    onWeeks: (weeks: number) => void;
    /** Changes places with the one before (-1) or after (1). */
    onMove: (step: -1 | 1) => void;
    onRemove: () => void;
}

/**
 * One planned phase: until when it runs and the weight to expect then, its weeks, its place among the others and a bin.
 * The name and its line stand alone at the top: in step 2 of #611 they will open the sheet of this phase.
 * @param props - Component props, see {@link PlannedPhaseRowProps}
 * @returns The row
 */
const PlannedPhaseRow = ({ entry, index, count, weightAtEnd, onWeeks, onMove, onRemove }: PlannedPhaseRowProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const { t: tPhase } = useTranslations(phaseNames);
    const phase = tPhase(entry.phase);
    const date = formatDayMonthYear(entry.end);
    const until = weightAtEnd === null
        ? t('until', { date })
        : t('untilWithWeight', { date, weight: weightAtEnd.toLocaleString(language, { maximumFractionDigits: 0 }) });
    return (
        <View style={styles.row} testID={`planned-${index}`}>
            <View style={styles.line}>
                <View style={styles.texts}>
                    <Text style={styles.name}>{phase}</Text>
                    <Text style={styles.until} testID={`planned-dates-${index}`}>{until}</Text>
                </View>
                <IconButton onPress={onRemove} accessibilityLabel={t('remove', { phase })} testID={`planned-remove-${index}`}>
                    <TrashIcon color={colors.textSecondary} size={ICON_SIZE} />
                </IconButton>
            </View>
            <View style={styles.line}>
                <View style={styles.texts}>
                    <Stepper
                        value={String(entry.weeks)}
                        unit={t('weeks')}
                        onDecrease={() => onWeeks(entry.weeks - 1)}
                        onIncrease={() => onWeeks(entry.weeks + 1)}
                        decreaseLabel={t('less', { phase })}
                        increaseLabel={t('more', { phase })}
                        canDecrease={entry.weeks > PLANNED_WEEKS_LIMITS.min}
                        canIncrease={entry.weeks < PLANNED_WEEKS_LIMITS.max}
                        testID={`planned-weeks-${index}`}
                    />
                </View>
                {count > 1 ? (
                    <>
                        <IconButton onPress={() => onMove(-1)} disabled={index === 0} accessibilityLabel={t('earlier', { phase })} testID={`planned-up-${index}`}>
                            <View style={styles.up}><ChevronDownIcon color={colors.text} size={ICON_SIZE} /></View>
                        </IconButton>
                        <IconButton onPress={() => onMove(1)} disabled={index === count - 1} accessibilityLabel={t('later', { phase })} testID={`planned-down-${index}`}>
                            <ChevronDownIcon color={colors.text} size={ICON_SIZE} />
                        </IconButton>
                    </>
                ) : null}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        ...smallSurface(colors),
        borderRadius: LIST_ITEM_RADIUS,
        paddingVertical: 10,
        paddingLeft: 14,
        paddingRight: 10,
        gap: 8,
    },
    line: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    texts: {
        flex: 1,
        alignItems: 'flex-start',
    },
    name: {
        ...TEXT.listItem,
        color: colors.text,
    },
    until: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    up: {
        transform: [{ rotate: '180deg' }],
    },
});

export default PlannedPhaseRow;
