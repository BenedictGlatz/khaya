/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { DEFAULT_PLANNED_WEEKS, MAX_PLANNED_PHASES, datePlannedPhases } from '@core/calculations';
import type { ForecastPoint, GoalPhase, PlannedPhase } from '@core/calculations';
import { formatDayMonthYear, toLocalISODate } from '@core/utils/dates';
import { phaseRemainder } from '@core/utils/phaseDates';
import type { PhaseRange } from '@core/utils/phaseDates';
import phaseNames from '@features/dashboard/phaseNames.i18n';
import { useTranslations } from '@i18n/useTranslations';
import BottomSheet from '@shared/BottomSheet';
import Button from '@shared/Button';
import SheetHeader from '@shared/SheetHeader';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_GAP, LIST_ITEM_RADIUS, MIN_TOUCH_TARGET, PAGE_PADDING, smallSurface } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import strings from './PhasePlanSheet.i18n';
import PlannedPhaseRow from './PlannedPhaseRow';

const PHASES: readonly GoalPhase[] = ['cut', 'maintenance', 'bulk'];

/** Props of {@link PhasePlanSheet}. */
export interface PhasePlanSheetProps {
    visible: boolean;
    /** The running phase and its days. */
    phase: GoalPhase;
    range: PhaseRange;
    /** The phases planned after it, in order. */
    planned: readonly PlannedPhase[];
    /** The plan's line to the end of the last phase, for the weight each phase ends with; empty when unknown. */
    weightsAtEnd: readonly ForecastPoint[];
    /** Called with the whole new plan; each change is stored at once. */
    onChange: (planned: PlannedPhase[]) => void;
    /** Opens the date picker for the end of the running phase. */
    onPickEnd: () => void;
    onClose: () => void;
}

/**
 * The sheet behind *Plan* on Start (#611): the running phase with its end, the phases planned after it, and a button that
 * adds another. Only their order and weeks are kept; their dates follow from the end of the running phase (ADR 0034).
 * @param props - Component props, see {@link PhasePlanSheetProps}
 * @returns The sheet
 */
const PhasePlanSheet = ({ visible, phase, range, planned, weightsAtEnd, onChange, onPickEnd, onClose }: PhasePlanSheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { t: tPhase } = useTranslations(phaseNames);
    // "Add a phase" asks in its own place which one.
    const [isChoosing, setIsChoosing] = useState(false);

    const today = new Date();
    const end = formatDayMonthYear(range.end);
    const remainder = phaseRemainder(range, today);
    let running = t('runsUntil', { date: end });
    if (remainder.kind === 'notStarted') running = t('runsFromTo', { start: formatDayMonthYear(range.start), end });
    if (remainder.kind === 'over') running = t('overSince', { date: end });

    const weightOn = (date: Date): number | null => weightsAtEnd.find(point => point.phaseEnd && point.date === toLocalISODate(date))?.weight ?? null;
    const changeWeeks = (index: number, weeks: number): void =>
        onChange(planned.map((entry, position) => (position === index ? { ...entry, weeks } : entry)));
    const move = (index: number, step: -1 | 1): void => {
        const moved = planned[index];
        if (!moved) return;
        const others = planned.filter((_, position) => position !== index);
        others.splice(index + step, 0, moved);
        onChange(others);
    };
    const append = (added: GoalPhase): void => {
        setIsChoosing(false);
        onChange([...planned, { phase: added, weeks: DEFAULT_PLANNED_WEEKS }]);
    };
    const close = (): void => {
        setIsChoosing(false);
        onClose();
    };

    const appendButton = isChoosing ? (
        <View style={styles.choices}>
            {PHASES.map(choice => (
                <Button
                    key={choice}
                    compact
                    variant="secondary"
                    title={tPhase(choice)}
                    onPress={() => append(choice)}
                    accessibilityHint={t('add', { weeks: DEFAULT_PLANNED_WEEKS })}
                    style={styles.choice}
                    testID={`planned-add-${choice}`}
                />
            ))}
        </View>
    ) : (
        <Button title={t('append')} variant="outline" onPress={() => setIsChoosing(true)} style={styles.append} textStyle={styles.appendText} testID="planned-append" />
    );

    return (
        <BottomSheet visible={visible} onClose={close} testID="phase-plan-sheet">
            <SheetHeader title={t('title')} onClose={close} closeTestID="phase-plan-close" />
            <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
                <View style={styles.running} testID="phase-plan-running">
                    <View style={styles.texts}>
                        <Text style={styles.name}>{tPhase(phase)}</Text>
                        <Text style={styles.until}>{running}</Text>
                    </View>
                    <TouchableOpacity style={styles.changeEnd} onPress={onPickEnd} accessibilityRole="button" testID="phase-plan-end">
                        <Text style={styles.changeEndText}>{t('changeEnd')}</Text>
                    </TouchableOpacity>
                </View>
                {datePlannedPhases(planned, range.end, today).map((entry, index) => (
                    <PlannedPhaseRow
                        key={`${index}-${entry.phase}`}
                        entry={entry}
                        index={index}
                        count={planned.length}
                        weightAtEnd={weightOn(entry.end)}
                        onWeeks={weeks => changeWeeks(index, weeks)}
                        onMove={step => move(index, step)}
                        onRemove={() => onChange(planned.filter((_, position) => position !== index))}
                    />
                ))}
                {planned.length < MAX_PLANNED_PHASES ? appendButton : null}
            </ScrollView>
            <View style={styles.footer}>
                <Button title={t('done')} onPress={close} testID="phase-plan-done" />
            </View>
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    scroll: {
        flexGrow: 0,
        flexShrink: 1,
    },
    body: {
        paddingHorizontal: PAGE_PADDING,
        gap: LIST_ITEM_GAP,
    },
    // The accent's rim marks the phase that runs.
    running: {
        ...smallSurface(colors),
        borderColor: colors.primary,
        borderRadius: LIST_ITEM_RADIUS,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 10,
        paddingHorizontal: 14,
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
    changeEnd: {
        minHeight: MIN_TOUCH_TARGET,
        justifyContent: 'center',
    },
    changeEndText: {
        ...TEXT.link,
        color: colors.primaryText,
    },
    append: {
        borderStyle: 'dashed',
        borderColor: colors.textMuted,
    },
    appendText: {
        color: colors.text,
    },
    // As high as the button whose place it takes, so nothing jumps.
    choices: {
        flexDirection: 'row',
        gap: 8,
        paddingVertical: 5,
    },
    choice: {
        flexGrow: 1,
        paddingHorizontal: 12,
    },
    footer: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 12,
    },
});

export default PhasePlanSheet;
