/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { ForecastPoint, GoalPhase, PhaseSpan, PlannedPhase, WeighInPoint } from '@core/calculations';
import { playSound } from '@core/sound';
import type { ISODate } from '@core/storage/types';
import { formatDayMonthYear, toLocalISODate } from '@core/utils/dates';
import { isPhaseRunning, phaseRemainder } from '@core/utils/phaseDates';
import type { PhaseRange } from '@core/utils/phaseDates';
import { ChevronDownIcon } from '@features/dashboard/DashboardIcons';
import PhasePickerModal from '@features/dashboard/PhasePickerModal';
import PhasePlanSheet from '@features/dashboard/PhasePlanSheet';
import RefeedRow from '@features/dashboard/RefeedRow';
import WeightChart from '@features/dashboard/WeightChart';
import WeightInputModal from '@features/dashboard/WeightInputModal';
import phaseNames from '@features/dashboard/phaseNames.i18n';
import { FORECAST_DAYS, MIN_CHART_POINTS, phasesDaysAhead, planOutcome, shortDate, toChartPoints } from '@features/dashboard/weightChartData';
import type { PlanOutcome, WeightView } from '@features/dashboard/weightChartData';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import DatePickerModal from '@shared/DatePickerModal';
import SectionHeader from '@shared/SectionHeader';
import SegmentedControl from '@shared/SegmentedControl';
import { ChevronRightIcon } from '@shared/icons';
import type { RefeedState } from '@shared/useGoalProfile';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { CARD_EDGE_WIDTH, CARD_PADDING, MIN_TOUCH_TARGET, PAGE_PADDING } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import PhaseSwitchDialog from './PhaseSwitchDialog';
import strings from './PhaseWeightCard.i18n';
import { useWeightHistory } from './useWeightHistory';

const PHASE_ORDER: GoalPhase[] = ['bulk', 'maintenance', 'cut'];
const VIEWS: WeightView[] = ['month', 'year', 'phases'];
// The chart spans the screen minus the page's padding and the card's padding and rim.
const CHART_HORIZONTAL_INSET = 2 * (PAGE_PADDING + CARD_PADDING + CARD_EDGE_WIDTH);
const ARROW_SIZE = 16;

/** Props of {@link PhaseWeightCard}. */
export interface PhaseWeightCardProps {
    phase: GoalPhase;
    range: PhaseRange;
    /** This phase and the planned ones with their days. */
    spans: readonly PhaseSpan[];
    plannedPhases: readonly PlannedPhase[];
    onPhaseChange: (phase: GoalPhase) => void;
    /** The daily calorie target a phase would give, for the warning before an early switch. */
    caloriesFor: (phase: GoalPhase) => number;
    onStartDateChange: (date: Date) => void;
    onEndDateChange: (date: Date) => void;
    onPlannedPhasesChange: (planned: PlannedPhase[]) => void;
    /** Shown as the current weight until the first weigh-in, in kg. */
    initialWeight?: number;
    /** The weight as planned from a day on, to at most so many days ahead (#333, #398). */
    planLine: (weighIns: readonly WeighInPoint[], chartStart: ISODate, days: number) => ForecastPoint[];
    /** The cut's refeed days (#446); left out or null, the card says nothing of them. */
    refeed?: RefeedState | null;
}

/** Which dialog is open, if any. `planEnd` is the end date opened from the planning sheet, which comes back after it. */
type OpenDialog = 'phase' | 'plan' | 'start' | 'end' | 'planEnd' | 'weight' | null;

/**
 * Start's card of the goal phase and the weight (#611, ADR 0091): the phase as a menu button and how long it still runs, the
 * current weight, which opens the dialog to log one, and the weight's curve with the plan, over a month, a year or the planned
 * phases. Switching before the phase's end asks first. The section's link opens the sheet that plans the next phases.
 * @param props - Component props, see {@link PhaseWeightCardProps}
 * @returns The rendered card with its dialogs
 */
const PhaseWeightCard = ({
    phase, range, spans, plannedPhases, onPhaseChange, caloriesFor, onStartDateChange, onEndDateChange, onPlannedPhasesChange,
    initialWeight = 0, planLine, refeed = null,
}: PhaseWeightCardProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const { t: tPhase } = useTranslations(phaseNames);
    const styles = createStyles(colors);
    const navigation = useNavigation();
    const { width: screenWidth } = useWindowDimensions();
    const { history, weighIns, currentWeight, todayWeight, lastEntry, saveEntry, refresh } = useWeightHistory(initialWeight);
    const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
    // The phase chosen while the current one still runs, waiting for the user to confirm the switch.
    const [pendingSwitch, setPendingSwitch] = useState<GoalPhase | null>(null);
    // Until the user picks a view, the phases are shown as soon as some are planned.
    const [chosenView, setChosenView] = useState<WeightView | null>(null);
    const view = chosenView ?? (plannedPhases.length > 0 ? 'phases' : 'month');
    const close = (): void => setOpenDialog(null);

    const today = new Date();
    const daysAhead = phasesDaysAhead(spans, today);
    const points = toChartPoints(history, view, today, daysAhead);
    // To the end of the last phase, for its view and the planning sheet. One weigh-in is enough for it.
    const phasesPlan = planLine(weighIns, toLocalISODate(today), daysAhead);
    const firstPoint = points[0];
    let plan: ForecastPoint[] = [];
    if (view === 'phases') plan = phasesPlan;
    else if (firstPoint && points.length >= MIN_CHART_POINTS) plan = planLine(weighIns, firstPoint.date, FORECAST_DAYS[view]);
    const outcome = planOutcome(plan, view === 'phases' ? spans : []);

    const remainderText = (): string => {
        const remainder = phaseRemainder(range, today);
        if (remainder.kind === 'notStarted') return t('startsOn', { date: shortDate(toLocalISODate(range.start)) });
        if (remainder.kind === 'running') return t('daysLeft', { count: remainder.daysLeft });
        return remainder.kind === 'lastDay' ? t('lastDay') : t('over', { count: remainder.daysOver });
    };
    const outcomeText = (said: PlanOutcome): string => {
        const weight = said.weight.toLocaleString(language, { maximumFractionDigits: said.kind === 'afterPhase' ? 0 : 1 });
        if (said.kind === 'onDay') return t('onDay', { weight, date: shortDate(said.date) });
        return t(said.phase === 'cut' ? 'afterCut' : 'afterBulk', { weight });
    };
    // Whose weight it is: today's, that of an earlier day, or only the one given at setup.
    let weightLabel = t('logWeight');
    if (todayWeight !== null) weightLabel = t('weightToday');
    else if (lastEntry) weightLabel = t('weightOn', { date: shortDate(lastEntry.date) });

    const startPhase = (next: GoalPhase): void => {
        playSound('phase');
        onPhaseChange(next);
    };
    // A phase that has not reached its end date is ended early only after a warning
    // saying what changes: the daily target. The dates stay; nothing is deleted.
    const handleSelectPhase = (selected: GoalPhase): void => {
        close();
        if (selected === phase) return;
        if (isPhaseRunning(range, new Date())) setPendingSwitch(selected);
        else startPhase(selected);
    };
    const confirmSwitch = (): void => {
        if (pendingSwitch !== null) startPhase(pendingSwitch);
        setPendingSwitch(null);
    };
    // Loaded again on opening, so a weigh-in Apple Health just sent fills the field.
    const openLog = (): void => {
        setOpenDialog('weight');
        void refresh();
    };

    return (
        <View>
            <SectionHeader title={t('title')} actionLabel={t('plan')} onAction={() => setOpenDialog('plan')} actionTestID="phase-plan" />

            <Card style={styles.card}>
                <View style={styles.row}>
                    <TouchableOpacity
                        style={styles.phaseSelector}
                        onPress={() => setOpenDialog('phase')}
                        activeOpacity={0.8}
                        testID="phase-selector"
                        accessibilityRole="button"
                        accessibilityHint={t('selectPhase')}
                    >
                        <Text style={styles.phaseLabel}>{tPhase(phase)}</Text>
                        <ChevronDownIcon color={colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.remainder} testID="phase-day">{remainderText()}</Text>
                </View>

                <View style={styles.weightRow}>
                    <TouchableOpacity onPress={openLog} activeOpacity={0.7} accessibilityRole="button" accessibilityHint={t('logWeight')} testID="weight-card">
                        <Text style={styles.weightValue}>
                            {currentWeight > 0 ? currentWeight.toLocaleString(language) : t('noWeight')}
                            <Text style={styles.weightUnit}> {t('common:kg')}</Text>
                        </Text>
                        <Text style={[styles.label, lastEntry ? null : styles.labelAction]} testID="weight-label">{weightLabel}</Text>
                    </TouchableOpacity>
                    {/* Beside the weight where there is room, below it over the whole width where not. */}
                    <View style={styles.views}>
                        <SegmentedControl
                            options={VIEWS.map(option => ({ value: option, label: t(option), testID: `weight-view-${option}` }))}
                            selected={view}
                            onSelect={setChosenView}
                            stretch
                            isNarrow
                        />
                    </View>
                </View>

                <WeightChart points={points} plan={plan} spans={spans} view={view} width={screenWidth - CHART_HORIZONTAL_INSET} />

                <View style={styles.footer}>
                    <Text style={styles.outcome} testID="weight-forecast">{outcome ? outcomeText(outcome) : ''}</Text>
                    <TouchableOpacity
                        style={styles.entries}
                        onPress={() => navigation.navigate('WeightLog')}
                        accessibilityRole="link"
                        accessibilityLabel={t('entriesSpoken')}
                        testID="weight-log-open"
                    >
                        <Text style={styles.entriesText}>{t('entries')}</Text>
                        <ChevronRightIcon color={colors.primaryText} size={ARROW_SIZE} />
                    </TouchableOpacity>
                </View>
                {refeed ? <RefeedRow refeed={refeed} /> : null}
            </Card>

            <PhasePickerModal
                visible={openDialog === 'phase'}
                options={PHASE_ORDER.map(id => ({ id, label: tPhase(id), calories: caloriesFor(id) }))}
                selected={phase}
                onSelect={handleSelectPhase}
                onClose={close}
                startText={formatDayMonthYear(range.start)}
                endText={formatDayMonthYear(range.end)}
                onPickStart={() => setOpenDialog('start')}
                onPickEnd={() => setOpenDialog('end')}
            />
            <PhaseSwitchDialog
                phase={phase}
                end={range.end}
                next={pendingSwitch}
                caloriesFor={caloriesFor}
                onConfirm={confirmSwitch}
                onCancel={() => setPendingSwitch(null)}
            />
            <PhasePlanSheet
                visible={openDialog === 'plan'}
                phase={phase}
                range={range}
                planned={plannedPhases}
                weightsAtEnd={phasesPlan}
                onChange={onPlannedPhasesChange}
                onPickEnd={() => setOpenDialog('planEnd')}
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
                visible={openDialog === 'end' || openDialog === 'planEnd'}
                title={t('selectEndDate')}
                selectedDate={range.end}
                onConfirm={onEndDateChange}
                onClose={() => setOpenDialog(openDialog === 'planEnd' ? 'plan' : null)}
            />
            <WeightInputModal
                visible={openDialog === 'weight'}
                todayWeight={todayWeight}
                lastEntry={lastEntry}
                onClose={close}
                onSave={saveEntry}
            />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        paddingVertical: 14,
        gap: 8,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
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
    remainder: {
        ...TEXT.link,
        flexShrink: 1,
        textAlign: 'right',
        color: colors.textSecondary,
    },
    weightRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: 10,
        rowGap: 12,
        marginBottom: 6,
    },
    weightValue: {
        ...TEXT.cardNumber,
        color: colors.text,
    },
    weightUnit: {
        fontFamily: FONT_FAMILY.display600,
        fontSize: 18,
        color: colors.textSecondary,
    },
    label: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    // Nothing logged yet: the line says what a tap does.
    labelAction: {
        color: colors.primaryText,
    },
    views: {
        flexGrow: 1,
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: -6,
    },
    outcome: {
        ...TEXT.secondary,
        fontFamily: FONT_FAMILY.body700,
        flex: 1,
        color: colors.textSecondary,
    },
    entries: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        minHeight: MIN_TOUCH_TARGET,
    },
    entriesText: {
        ...TEXT.link,
        color: colors.primaryText,
    },
});

export default PhaseWeightCard;
