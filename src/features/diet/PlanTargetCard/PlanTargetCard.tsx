/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { calorieBar } from '@core/calculations';
import type { DailyTargets } from '@core/calculations';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import { ChevronRightIcon } from '@shared/icons';
import ArcGauge from '@shared/ArcGauge';
import MacroBars from '@shared/MacroBars';
import Tag from '@shared/Tag';
import SegmentedControl from '@shared/SegmentedControl';
import EatenCheckbox from '@features/diet/EatenCheckbox';
import { targetStatus } from '@features/diet/plannerTotals';
import type { EatenState, MacroTotals } from '@features/diet/plannerTotals';
import strings from './PlanTargetCard.i18n';

// The pill at the arc's bottom that ticks off the day or the week.
const TICK_PILL_HEIGHT = 40;

/** Whether the card sums up the selected day or the week's daily average. */
export type PlanTargetView = 'day' | 'week';

/** Props of {@link PlanTargetCard}. */
export interface PlanTargetCardProps {
    view: PlanTargetView;
    onChangeView: (view: PlanTargetView) => void;
    /** What is planned: for the day, or the week's daily average. */
    totals: MacroTotals;
    targets: DailyTargets;
    /** The shown day is a refeed day (#446), so its target is higher. */
    isRefeed?: boolean;
    /** How far off the calorie target still counts as a hit, in kcal. */
    calorieTolerance: number;
    /** How many of the shown meals are ticked off; 'empty' shows no tick button. */
    eaten: EatenState;
    /** Ticks every shown meal off, or all back when every one is ticked. */
    onToggleEaten: () => void;
    /** Opens sugar, fibre, vitamins and minerals (#528, #567), on a tap on the calories, the macros or the line below them. */
    onOpenMicronutrients: () => void;
}

/**
 * The planner's target (#243): a switch between the day and the week, the
 * planned calories in an arc that fills towards the target (and goes on in
 * the warning colour past it), what is left or too much, a button ticking
 * off all the meals, and the three macros below. A tap on the figures opens sugar, fibre, vitamins and minerals (#528, #567);
 * the switch and the tick button lie beside those areas, not inside them, so a tap never does two things.
 * @param props - Component props, see {@link PlanTargetCardProps}
 * @returns The card
 */
const PlanTargetCard = ({ view, onChangeView, totals, targets, isRefeed = false, calorieTolerance, eaten, onToggleEaten, onOpenMicronutrients }: PlanTargetCardProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const number = (value: number): string => Math.round(value).toLocaleString(language);

    const isWeek = view === 'week';
    const calories = Math.round(totals.calories);
    const status = targetStatus(calories, targets.calories, calorieTolerance);
    const bar = calorieBar(calories, targets.calories, calorieTolerance);
    const difference = Math.abs(calories - targets.calories);
    let statusText = t('onTarget');
    if (status === 'over') statusText = t(isWeek ? 'overPerDay' : 'over', { amount: number(difference) });
    if (status === 'under') statusText = t('open', { amount: number(difference) });
    const statusStyle = status === 'hit' ? styles.statusHit : status === 'over' ? styles.statusOver : null;

    const allTicked = eaten === 'all';
    const tickText = isWeek ? t(allTicked ? 'untickWeek' : 'tickWeek') : t(allTicked ? 'untickDay' : 'tickDay');
    const tickPill = eaten === 'empty' ? null : (
        <View style={styles.tickPill}>
            <EatenCheckbox state={eaten} label={tickText} onToggle={onToggleEaten} testID={isWeek ? 'planner-week-check' : 'planner-day-check'} />
            {/* The words tick off too; the circle alone carries the switch the iPhone ticks with. */}
            <TouchableOpacity onPress={onToggleEaten} accessible={false} style={styles.tickTextButton}>
                <Text style={styles.tickText}>{tickText}</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <Card testID="planner-target">
            <View style={styles.switchRow}>
                <SegmentedControl<PlanTargetView>
                    options={[
                        { value: 'day', label: t('day'), testID: 'planner-view-day' },
                        { value: 'week', label: t('week'), testID: 'planner-view-week' },
                    ]}
                    selected={view}
                    onSelect={onChangeView}
                    tone="quiet"
                />
            </View>
            {isRefeed ? <View style={styles.refeed}><Tag label={t('refeed')} tone="accent" testID="planner-refeed" /></View> : null}

            <ArcGauge filled={bar.filled} over={bar.over} footer={tickPill}>
                {/* No button of its own for a screen reader: the line below the macros is it. */}
                <TouchableOpacity onPress={onOpenMicronutrients} accessible={false} style={styles.figures}>
                    <Text style={styles.calories} testID="planner-calories">{number(calories)}</Text>
                    <Text style={styles.target}>{t(isWeek ? 'ofTargetAverage' : 'ofTarget', { target: number(targets.calories) })}</Text>
                    <Text style={[styles.status, statusStyle]} testID="planner-status">{statusText}</Text>
                </TouchableOpacity>
            </ArcGauge>

            <TouchableOpacity
                onPress={onOpenMicronutrients}
                style={styles.macros}
                accessibilityRole="button"
                accessibilityLabel={t('micronutrients')}
                testID="planner-micronutrients"
            >
                <MacroBars values={totals} targets={targets} />
                <View style={styles.moreRow}>
                    <Text style={styles.moreText}>{t('micronutrients')}</Text>
                    <ChevronRightIcon color={colors.primaryText} size={16} />
                </View>
            </TouchableOpacity>
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // A row, so the switch (which sizes itself to its options) sits in the middle.
    switchRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: 22,
    },
    // Drawn up into the room below the switch.
    refeed: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: -8,
        marginBottom: 12,
    },
    calories: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 42,
        lineHeight: 46,
        color: colors.text,
    },
    target: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 14,
        lineHeight: 18,
        color: colors.textSecondary,
    },
    status: {
        ...TEXT.link,
        marginTop: 4,
        color: colors.textSecondary,
    },
    statusHit: {
        color: colors.primaryText,
    },
    statusOver: {
        color: colors.warningText,
    },
    tickPill: {
        height: TICK_PILL_HEIGHT,
        borderRadius: TICK_PILL_HEIGHT / 2,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceLight,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 6,
        paddingRight: 14,
        gap: 8,
    },
    tickTextButton: {
        justifyContent: 'center',
        height: '100%',
    },
    tickText: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 14,
        color: colors.text,
    },
    figures: {
        alignItems: 'center',
    },
    macros: {
        marginTop: 18,
        gap: 14,
    },
    moreRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
    },
    moreText: {
        ...TEXT.link,
        color: colors.primaryText,
    },
});

export default PlanTargetCard;
