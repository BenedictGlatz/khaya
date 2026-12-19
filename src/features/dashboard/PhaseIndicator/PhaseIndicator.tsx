/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';
import { PHASE_COLORS } from '@theme/colors';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { CARD_PADDING, MIN_TOUCH_TARGET, cardSurface } from '@theme/surfaces';
import type { GoalPhase } from '@core/calculations';
import { formatDayMonthYear } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import { ChevronDownIcon } from '@features/dashboard/DashboardIcons';
import DatePickerModal from '@shared/DatePickerModal';
import SectionHeader from '@shared/SectionHeader';
import PhasePickerModal from '@features/dashboard/PhasePickerModal';
import Chameleon, { CHAMELEON_FOOT, CHAMELEON_VIEW } from '@features/dashboard/Chameleon';
import { isPhaseRunning, phaseDay } from '@features/dashboard/phaseDates';
import { BRANCH_PATH, BRANCH_VIEW, branchSpot } from '@features/dashboard/phaseBranch';
import { confirmAlert } from '@core/utils/confirmAlert';
import type { PhaseRange } from '@features/dashboard/phaseDates';
import strings from './PhaseIndicator.i18n';

const PHASE_ORDER: GoalPhase[] = ['bulk', 'cut', 'maintenance'];
const BRANCH_WIDTH = 7;
// The chameleon's width in the branch's drawing units, and how far it sinks onto the branch.
const CHAMELEON_WIDTH = 80;
const CHAMELEON_SINK = 3;
// The bud's centre: yellow when it opens into the flower at the goal.
const BUD_CENTRE = '#FFF6D6';
const BLOOM_CENTRE = '#FFD166';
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
const PhaseIndicator = ({ phase, range, onPhaseChange, caloriesFor, onStartDateChange, onEndDateChange }: PhaseIndicatorProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors, isDarkMode);
    const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
    const [branchWidth, setBranchWidth] = useState(0);
    const close = (): void => setOpenDialog(null);

    const today = phaseDay(range, new Date());
    const spot = branchSpot(today.progress, today.done);
    const phaseOptions = PHASE_ORDER.map(id => ({ id, label: t(id), color: PHASE_COLORS[id] }));

    let dayText = t('dayOf', { day: today.day, total: today.total });
    if (today.done) dayText = t('done');
    else if (today.day === 0) dayText = t('startsOn', { date: formatDayMonthYear(range.start, '.') });

    // The chameleon stands with its feet on the branch, its middle over the spot.
    const chameleonScale = CHAMELEON_WIDTH / CHAMELEON_VIEW.width;
    const chameleonHeight = CHAMELEON_VIEW.height * chameleonScale;
    const chameleonLeft = spot.x - CHAMELEON_WIDTH * CHAMELEON_FOOT.x;
    const chameleonTop = spot.y - chameleonHeight * CHAMELEON_FOOT.y + CHAMELEON_SINK;
    const bubbleLeft = `${((spot.x + CHAMELEON_WIDTH / 2) / BRANCH_VIEW.width) * 100}%` as const;

    // A phase that has not reached its end date is ended early only after a warning
    // saying what changes: the daily target. The dates stay; nothing is deleted.
    const handleSelectPhase = (selected: GoalPhase): void => {
        close();
        if (selected === phase) return;
        if (!isPhaseRunning(range, new Date())) {
            onPhaseChange(selected);
            return;
        }
        const message = t('switchMessage', {
            current: t(phase),
            next: t(selected),
            end: formatDayMonthYear(range.end, '.'),
            from: Math.round(caloriesFor(phase)),
            to: Math.round(caloriesFor(selected)),
        });
        confirmAlert(t('switchTitle'), message, () => onPhaseChange(selected), t('switchConfirm'));
    };

    const onBranchLayout = (event: LayoutChangeEvent): void => setBranchWidth(event.nativeEvent.layout.width);
    const branchHeight = (branchWidth * BRANCH_VIEW.height) / BRANCH_VIEW.width;

    return (
        <View>
            <SectionHeader title={t('title')} actionLabel={t('change')} onAction={() => setOpenDialog('phase')} actionTestID="phase-change" />

            <View style={styles.card}>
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
                        <Svg width={branchWidth} height={branchHeight} viewBox={`0 0 ${BRANCH_VIEW.width} ${BRANCH_VIEW.height}`} style={styles.overflowVisible}>
                            {/* The branch, a twig and three leaves */}
                            <Path d={BRANCH_PATH} fill="none" stroke={colors.branch} strokeWidth={BRANCH_WIDTH} strokeLinecap="round" />
                            <Path d="M150 82 C 158 90 166 92 172 92" fill="none" stroke={colors.branch} strokeWidth={4} strokeLinecap="round" />
                            <G fill={colors.leaf}>
                                <Path d="M172 92 C 178 84 188 84 192 88 C 187 94 178 96 172 92 Z" />
                                <Path d="M226 79 C 230 69 240 67 245 70 C 242 78 233 81 226 79 Z" />
                                <Path d="M104 81 C 100 72 92 69 87 71 C 89 79 97 83 104 81 Z" />
                            </G>
                            {/* The way already walked, in the accent */}
                            <Path
                                d={BRANCH_PATH}
                                fill="none"
                                stroke={colors.primary}
                                strokeWidth={BRANCH_WIDTH}
                                strokeLinecap="round"
                                strokeDasharray={`${spot.filledLength.toFixed(1)} 999`}
                            />
                            {today.done ? (
                                <G>
                                    <G fill={colors.primary}>
                                        <Circle cx={301} cy={61} r={6} />
                                        <Circle cx={310} cy={67} r={6} />
                                        <Circle cx={307} cy={77} r={6} />
                                        <Circle cx={295} cy={77} r={6} />
                                        <Circle cx={292} cy={67} r={6} />
                                    </G>
                                    <Circle cx={301} cy={69} r={4.5} fill={BLOOM_CENTRE} />
                                    <Circle cx={276} cy={14} r={2.4} fill={colors.fat} />
                                    <Circle cx={296} cy={30} r={2.2} fill={colors.protein} />
                                    <Circle cx={240} cy={24} r={2.2} fill={colors.carbs} />
                                    <Circle cx={226} cy={44} r={2} fill={colors.fat} />
                                </G>
                            ) : (
                                <G>
                                    <Circle cx={303} cy={71} r={6.5} fill={colors.primary} />
                                    <Circle cx={303} cy={71} r={2.6} fill={BUD_CENTRE} />
                                </G>
                            )}
                            <G transform={`translate(${chameleonLeft.toFixed(1)} ${chameleonTop.toFixed(1)}) scale(${chameleonScale})`}>
                                <Chameleon color={colors.primary} pose={today.done ? 'happy' : 'idle'} />
                            </G>
                        </Svg>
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
            </View>

            <PhasePickerModal
                visible={openDialog === 'phase'}
                title={t('selectPhase')}
                options={phaseOptions}
                selected={phase}
                onSelect={handleSelectPhase}
                onClose={close}
            />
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

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    card: {
        ...cardSurface(colors, isDarkMode),
        paddingVertical: 16,
        paddingHorizontal: CARD_PADDING,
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
