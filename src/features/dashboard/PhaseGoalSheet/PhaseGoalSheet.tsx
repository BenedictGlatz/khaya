/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { PLANNED_WEEKS_LIMITS, isChangingPhase } from '@core/calculations';
import type { GoalPhase, RunningPhaseGoal } from '@core/calculations';
import { addDays, daysBetween, formatDayMonthYear, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { formatSigned } from '@core/utils/signedNumber';
import phaseNames from '@features/dashboard/phaseNames.i18n';
import { draftOutcome, weeksShown, withPercentStep, withWayOut, withWeekStep, withWeightStep } from '@features/dashboard/phaseGoalDraft';
import type { DraftBasis, PhaseDraft } from '@features/dashboard/phaseGoalDraft';
import type { PhasePlanRow } from '@features/dashboard/phasePlanRows';
import { shortDate } from '@features/dashboard/weightChartData';
import { useTranslations } from '@i18n/useTranslations';
import BottomSheet from '@shared/BottomSheet';
import Button from '@shared/Button';
import IconButton from '@shared/IconButton';
import SheetHeader from '@shared/SheetHeader';
import Stepper from '@shared/Stepper';
import { ChevronDownIcon, TrashIcon } from '@shared/icons';
import type { GoalBasis } from '@shared/useGoalProfile';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_GAP, MIN_TOUCH_TARGET, PAGE_PADDING } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import GoalStepperRow from './GoalStepperRow';
import PhaseGoalResultBox from './PhaseGoalResultBox';
import strings from './PhaseGoalSheet.i18n';

const ICON_SIZE = 18;

/** Props of {@link PhaseGoalSheet}. */
export interface PhaseGoalSheetProps {
    visible: boolean;
    /** The phase the sheet is about. */
    row: PhasePlanRow;
    /** When and at which weight the goal of the running phase was set; null for a planned phase or without a goal. */
    setFrom: RunningPhaseGoal['from'] | null;
    /** The phase before a planned one, and whether there is one after it to change places with. */
    before: GoalPhase | null;
    hasNext: boolean;
    basis: GoalBasis;
    /** Stores the length and the goal. */
    onSave: (draft: PhaseDraft) => void;
    /** Changes places with the planned phase before (-1) or after (1); stored at once. */
    onMove: (step: -1 | 1) => void;
    /** Takes a planned phase out of the plan. */
    onRemove: () => void;
    /** Opens the date picker for the end of the running phase. */
    onPickEnd: () => void;
    onClose: () => void;
}

/**
 * The sheet of a single phase (#611, ADR 0092): how long it is, and for a cut or a bulk the weight at its end and its calories.
 * The one changed last stays, the other follows, and a box says what it means for the day and the week. Nothing is stored
 * before the button at the bottom, since the daily target goes by it. A planned phase can also be moved or removed.
 * @param props - Component props, see {@link PhaseGoalSheetProps}
 * @returns The sheet
 */
const PhaseGoalSheet = ({ visible, row, setFrom, before, hasNext, basis, onSave, onMove, onRemove, onPickEnd, onClose }: PhaseGoalSheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const { t: tPhase } = useTranslations(phaseNames);
    // Null until the user changes something. Starts over each time the sheet opens.
    const [changed, setChanged] = useState<PhaseDraft | null>(null);
    const [wasVisible, setWasVisible] = useState(visible);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) setChanged(null);
    }

    const isRunning = row.index === null;
    const draft = changed ?? { days: row.days, goal: row.goal };
    const end = isRunning ? addDays(new Date(), draft.days) : addDays(row.start, draft.days - 1);
    const { phase } = row;

    // A goal of the running phase counts from the day it was set; once changed, from today.
    const from = changed ? null : setFrom;
    const startWeight = from?.weight ?? row.startWeight;
    const draftBasis: DraftBasis | null = isChangingPhase(phase) && startWeight !== null && basis.tdee > 0
        ? { phase, startWeight, tdee: basis.tdee, generalPercent: basis.phasePercents[phase], manualOffset: basis.manualOffset }
        : null;
    const days = from ? daysBetween(fromLocalISODate(from.date), row.end) : draft.days;
    const outcome = draftBasis && draftOutcome({ ...draft, days }, draftBasis);

    const isWrong = outcome?.result.kind === 'wrongDirection';
    const needsAnyway = outcome?.result.kind === 'judged' && outcome.result.waysOut !== null;
    const save = (): void => {
        if (changed) onSave(changed);
        else onClose();
    };
    const length = isRunning
        ? t('until', { end: formatDayMonthYear(end) })
        : t('fromTo', { start: shortDate(toLocalISODate(row.start)), end: shortDate(toLocalISODate(end)) });

    return (
        <BottomSheet visible={visible} onClose={onClose} testID="phase-goal-sheet">
            <SheetHeader title={tPhase(phase)} onClose={onClose} closeTestID="phase-goal-close">
                {draft.goal ? (
                    <TouchableOpacity style={styles.link} onPress={() => setChanged({ ...draft, goal: null })} accessibilityRole="button" accessibilityHint={t('resetHint')} testID="phase-goal-reset">
                        <Text style={styles.linkText}>{t('reset')}</Text>
                    </TouchableOpacity>
                ) : null}
            </SheetHeader>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
                <GoalStepperRow title={t(isRunning ? 'timeLeft' : 'length')} note={length}>
                    <Stepper
                        value={String(weeksShown(draft.days))}
                        unit={t('weeks')}
                        onDecrease={() => setChanged(withWeekStep(draft, -1))}
                        onIncrease={() => setChanged(withWeekStep(draft, 1))}
                        decreaseLabel={t('shorter')}
                        increaseLabel={t('longer')}
                        canDecrease={weeksShown(draft.days) > PLANNED_WEEKS_LIMITS.min}
                        canIncrease={weeksShown(draft.days) < PLANNED_WEEKS_LIMITS.max}
                        testID="phase-goal-weeks"
                    />
                </GoalStepperRow>

                {draftBasis && outcome && draft.days > 0 ? (
                    <>
                        <GoalStepperRow title={t('goalWeight')} note={t('atTheEnd')}>
                            <Stepper
                                value={outcome.goalWeight.toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                                unit={t('common:kg')}
                                onDecrease={() => setChanged(withWeightStep(draft, outcome.goalWeight, -1))}
                                onIncrease={() => setChanged(withWeightStep(draft, outcome.goalWeight, 1))}
                                decreaseLabel={t('lighter')}
                                increaseLabel={t('heavier')}
                                testID="phase-goal-weight"
                            />
                        </GoalStepperRow>
                        <GoalStepperRow title={t('calories')} note={t('ofDemand')}>
                            <Stepper
                                value={formatSigned(Math.round(outcome.percent), language, 0)}
                                unit="%"
                                onDecrease={() => setChanged(withPercentStep(draft, draftBasis.phase, outcome.percent, -1))}
                                onIncrease={() => setChanged(withPercentStep(draft, draftBasis.phase, outcome.percent, 1))}
                                decreaseLabel={t('fewer')}
                                increaseLabel={t('more')}
                                testID="phase-goal-percent"
                            />
                        </GoalStepperRow>
                        <PhaseGoalResultBox
                            phase={draftBasis.phase}
                            startWeight={draftBasis.startWeight}
                            result={outcome.result}
                            onWayOut={way => setChanged(withWayOut(draft, way))}
                        />
                    </>
                ) : null}

                {isRunning ? (
                    <TouchableOpacity style={styles.link} onPress={onPickEnd} accessibilityRole="button" testID="phase-goal-end">
                        <Text style={styles.linkText}>{t('pickEnd')}</Text>
                    </TouchableOpacity>
                ) : (
                    <>
                        <GoalStepperRow title={t('place')} note={row.index === 0 || !before ? t('first') : t('after', { phase: tPhase(before) })} testID="phase-goal-place">
                            <View style={styles.arrows}>
                                <IconButton onPress={() => onMove(-1)} disabled={row.index === 0} accessibilityLabel={t('earlier')} testID="phase-goal-up">
                                    <View style={styles.up}><ChevronDownIcon color={colors.text} size={ICON_SIZE} /></View>
                                </IconButton>
                                <IconButton onPress={() => onMove(1)} disabled={!hasNext} accessibilityLabel={t('later')} testID="phase-goal-down">
                                    <ChevronDownIcon color={colors.text} size={ICON_SIZE} />
                                </IconButton>
                            </View>
                        </GoalStepperRow>
                        <TouchableOpacity style={styles.link} onPress={onRemove} accessibilityRole="button" testID="phase-goal-remove">
                            <TrashIcon color={colors.errorText} size={ICON_SIZE} />
                            <Text style={[styles.linkText, styles.removeText]}>{t('remove')}</Text>
                        </TouchableOpacity>
                    </>
                )}
            </ScrollView>
            <View style={styles.footer}>
                <Button title={t(needsAnyway ? 'anyway' : 'done')} onPress={save} disabled={isWrong} testID="phase-goal-done" />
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
    arrows: {
        flexDirection: 'row',
        gap: 8,
    },
    up: {
        transform: [{ rotate: '180deg' }],
    },
    link: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        minHeight: MIN_TOUCH_TARGET,
    },
    linkText: {
        ...TEXT.link,
        color: colors.primaryText,
    },
    removeText: {
        color: colors.errorText,
    },
    footer: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 12,
    },
});

export default PhaseGoalSheet;
