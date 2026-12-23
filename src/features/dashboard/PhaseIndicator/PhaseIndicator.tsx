/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import Svg from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import type { GoalPhase } from '@core/calculations';
import { playSound } from '@core/sound';
import { formatDayMonthYear } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import { ChevronDownIcon, PhaseIcon } from '@features/dashboard/DashboardIcons';
import DatePickerModal from '@shared/DatePickerModal';
import ConfirmModal from '@shared/ConfirmModal';
import { ChevronRightIcon } from '@shared/icons';
import SectionHeader from '@shared/SectionHeader';
import Card from '@shared/Card';
import RefeedRow from '@features/dashboard/RefeedRow';
import type { RefeedState } from '@shared/useGoalProfile';
import PhasePickerModal from '@features/dashboard/PhasePickerModal';
import { isPhaseRunning, phaseDay } from '@core/utils/phaseDates';
import { BRANCH_VIEW, branchSpot } from '@features/dashboard/phaseBranch';
import type { PhaseRange } from '@core/utils/phaseDates';
import PettableChameleon from './PettableChameleon';
import PhaseBranch from './PhaseBranch';
import strings from './PhaseIndicator.i18n';

const PHASE_ORDER: GoalPhase[] = ['bulk', 'maintenance', 'cut'];
// How far right of the chameleon's feet the speech bubble starts, in the branch's drawing units.
const BUBBLE_OFFSET = 40;
const DATE_HIT_SLOP = { top: 14, bottom: 14, left: 8, right: 8 };

/** Props of {@link PhaseIndicator}. */
export interface PhaseIndicatorProps {
    phase: GoalPhase;
    range: PhaseRange;
    onPhaseChange: (phase: GoalPhase) => void;
    /** The daily calorie target a phase would give, for the warning before an early switch. */
    caloriesFor: (phase: GoalPhase) => number;
    onStartDateChange: (date: Date) => void;
    onEndDateChange: (date: Date) => void;
    /** The cut's refeed days (#446); left out or null, the card says nothing of them. */
    refeed?: RefeedState | null;
}

/** Which dialog is open, if any. */
type OpenDialog = 'phase' | 'start' | 'end' | null;

/**
 * The goal-phase card of Start (#243): the phase as a menu button, which day
 * of it today is, and a branch the chameleon walks along from the start date
 * to the bud at the end date, which flowers once the goal is reached. The
 * phase and both dates can be changed; switching to another phase before the
 * current one's end date asks first, naming the daily target before and after.
 * @param props - Component props, see {@link PhaseIndicatorProps}
 * @returns The rendered card
 */
const PhaseIndicator = ({ phase, range, onPhaseChange, caloriesFor, onStartDateChange, onEndDateChange, refeed = null }: PhaseIndicatorProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
    // The phase chosen while the current one still runs, waiting for the user to confirm the switch.
    const [pendingSwitch, setPendingSwitch] = useState<GoalPhase | null>(null);
    const [branchWidth, setBranchWidth] = useState(0);
    const close = (): void => setOpenDialog(null);

    const today = phaseDay(range, new Date());
    const spot = branchSpot(today.progress, today.done);
    const phaseOptions = PHASE_ORDER.map(id => ({ id, label: t(id), calories: caloriesFor(id) }));

    let dayText = t('dayOf', { day: today.day, total: today.total });
    if (today.done) dayText = t('done');
    else if (today.day === 0) dayText = t('startsOn', { date: formatDayMonthYear(range.start, '.') });

    const bubbleLeft = `${((spot.x + BUBBLE_OFFSET) / BRANCH_VIEW.width) * 100}%` as const;

    const startPhase = (next: GoalPhase): void => {
        playSound('phase');
        onPhaseChange(next);
    };

    // A phase that has not reached its end date is ended early only after a warning
    // saying what changes: the daily target. The dates stay; nothing is deleted.
    const handleSelectPhase = (selected: GoalPhase): void => {
        close();
        if (selected === phase) return;
        if (!isPhaseRunning(range, new Date())) {
            startPhase(selected);
            return;
        }
        setPendingSwitch(selected);
    };
    const confirmSwitch = (): void => {
        if (pendingSwitch !== null) startPhase(pendingSwitch);
        setPendingSwitch(null);
    };
    const calories = (value: number): string => Math.round(value).toLocaleString(language);

    const onBranchLayout = (event: LayoutChangeEvent): void => setBranchWidth(event.nativeEvent.layout.width);
    const branchHeight = (branchWidth * BRANCH_VIEW.height) / BRANCH_VIEW.width;

    return (
        <View>
            <SectionHeader title={t('title')} actionLabel={t('change')} onAction={() => setOpenDialog('phase')} actionTestID="phase-change" />

            <Card style={styles.card}>
                <View style={styles.topRow}>
                    <TouchableOpacity
                        style={styles.phaseSelector}
                        onPress={() => setOpenDialog('phase')}
                        activeOpacity={0.8}
                        testID="phase-selector"
                        accessibilityRole="button"
                        accessibilityHint={t('selectPhase')}
                    >
                        <Text style={styles.phaseLabel}>{t(phase)}</Text>
                        <ChevronDownIcon color={colors.text} />
                    </TouchableOpacity>
                    <Text style={[styles.dayText, today.done ? styles.dayDone : null]} testID="phase-day">{dayText}</Text>
                </View>

                <View
                    style={[styles.branch, { height: branchHeight }]}
                    onLayout={onBranchLayout}
                    accessible
                    accessibilityRole="image"
                    accessibilityLabel={t('progress', { day: today.day, total: today.total })}
                >
                    {branchWidth > 0 ? (
                        <>
                            <Svg width={branchWidth} height={branchHeight} viewBox={`0 0 ${BRANCH_VIEW.width} ${BRANCH_VIEW.height}`} style={styles.overflowVisible}>
                                <PhaseBranch colors={colors} fill={spot.fill} isDone={today.done} />
                            </Svg>
                            <PettableChameleon phase={phase} spot={spot} isDone={today.done} width={branchWidth} height={branchHeight} />
                        </>
                    ) : null}
                    {today.day === 1 && !today.done ? (
                        <View style={[styles.bubble, { left: bubbleLeft }]}>
                            <Text style={styles.bubbleText}>{t('letsGo')}</Text>
                        </View>
                    ) : null}
                </View>

                <View style={styles.dateRow}>
                    <TouchableOpacity
                        onPress={() => setOpenDialog('start')}
                        hitSlop={DATE_HIT_SLOP}
                        accessibilityRole="button"
                        accessibilityLabel={t('startDate', { date: formatDayMonthYear(range.start, '.') })}
                        accessibilityHint={t('selectStartDate')}
                        testID="phase-start-date"
                    >
                        <Text style={styles.dateText}>{formatDayMonthYear(range.start, '.')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => setOpenDialog('end')}
                        hitSlop={DATE_HIT_SLOP}
                        accessibilityRole="button"
                        accessibilityLabel={t('endDate', { date: formatDayMonthYear(range.end, '.') })}
                        accessibilityHint={t('selectEndDate')}
                        testID="phase-end-date"
                    >
                        <Text style={styles.dateText}>{formatDayMonthYear(range.end, '.')}</Text>
                    </TouchableOpacity>
                </View>
                {refeed ? <RefeedRow refeed={refeed} /> : null}
            </Card>

            <PhasePickerModal
                visible={openDialog === 'phase'}
                options={phaseOptions}
                selected={phase}
                onSelect={handleSelectPhase}
                onClose={close}
                startText={formatDayMonthYear(range.start, '.')}
                endText={formatDayMonthYear(range.end, '.')}
                onPickStart={() => setOpenDialog('start')}
                onPickEnd={() => setOpenDialog('end')}
            />
            {/* Ending a running phase early: what changes is the daily target, shown before and after. */}
            <ConfirmModal
                visible={pendingSwitch !== null}
                icon={pendingSwitch ? <PhaseIcon phase={pendingSwitch} color={colors.primaryText} size={26} /> : undefined}
                title={t('switchTitle')}
                message={t('switchMessage', {
                    current: t(phase),
                    next: pendingSwitch ? t(pendingSwitch) : '',
                    end: formatDayMonthYear(range.end, '.'),
                })}
                confirmText={t('switchConfirm')}
                onConfirm={confirmSwitch}
                onCancel={() => setPendingSwitch(null)}
                confirmTestID="phase-switch-confirm"
            >
                {pendingSwitch ? (
                    <View style={styles.calorieChange} testID="phase-switch-calories">
                        <Text style={styles.caloriesBefore}>{calories(caloriesFor(phase))}</Text>
                        <ChevronRightIcon color={colors.textSecondary} size={18} />
                        <Text style={styles.caloriesAfter}>{t('kcal', { calories: calories(caloriesFor(pendingSwitch)) })}</Text>
                    </View>
                ) : null}
            </ConfirmModal>
            <DatePickerModal
                visible={openDialog === 'start'}
                title={t('selectStartDate')}
                selectedDate={range.start}
                onConfirm={onStartDateChange}
                onClose={close}
            />
            <DatePickerModal
                visible={openDialog === 'end'}
                title={t('selectEndDate')}
                selectedDate={range.end}
                onConfirm={onEndDateChange}
                onClose={close}
            />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    calorieChange: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        marginBottom: 22,
    },
    caloriesBefore: {
        ...TEXT.cardTitle,
        color: colors.textSecondary,
        textDecorationLine: 'line-through',
    },
    caloriesAfter: {
        ...TEXT.cardTitle,
        color: colors.primaryText,
    },
    card: {
        paddingVertical: 16,
        gap: 2,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    phaseSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        height: MIN_TOUCH_TARGET,
    },
    phaseLabel: {
        ...TEXT.cardTitle,
        color: colors.text,
    },
    dayText: {
        ...TEXT.link,
        color: colors.textSecondary,
    },
    dayDone: {
        color: colors.primaryText,
    },
    branch: {
        width: '100%',
    },
    overflowVisible: {
        overflow: 'visible',
    },
    bubble: {
        position: 'absolute',
        top: 8,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.surfaceLight,
    },
    bubbleText: {
        ...TEXT.label,
        fontFamily: FONT_FAMILY.body800,
        color: colors.text,
    },
    dateRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    dateText: {
        ...TEXT.label,
        color: colors.textMuted,
    },
});

export default PhaseIndicator;
