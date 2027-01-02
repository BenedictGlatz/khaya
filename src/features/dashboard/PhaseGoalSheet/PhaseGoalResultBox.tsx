/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ChangingPhase, PhaseGoalResult, PhasePace } from '@core/calculations';
import { formatSigned } from '@core/utils/signedNumber';
import { SCALE_PARTS, placeOnScale } from '@features/dashboard/phaseGoalDraft';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_RADIUS, SMALL_EDGE_WIDTH, smallSurface } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import strings from './PhaseGoalSheet.i18n';

const SCALE_HEIGHT = 12;
const MARKER_SIZE = 22;
const QUIET_PART = 0.55;
const WAY_HEIGHT = 56;

/** Props of {@link PhaseGoalResultBox}. */
export interface PhaseGoalResultBoxProps {
    phase: ChangingPhase;
    startWeight: number;
    result: PhaseGoalResult;
    /** Takes one of the two ways out of a goal that is too fast. */
    onWayOut: (way: PhasePace) => void;
}

/**
 * What a goal means: the calories a day, the pace, and where it stands between gentle and too fast. Too fast, it offers two
 * ways out; a goal the wrong way round gets a word instead.
 * @param props - Component props, see {@link PhaseGoalResultBoxProps}
 * @returns The box, or nothing while there is nothing to judge
 */
const PhaseGoalResultBox = ({ phase, startWeight, result, onWayOut }: PhaseGoalResultBoxProps): ReactElement | null => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const number = (value: number, digits = 1): string => value.toLocaleString(language, { maximumFractionDigits: digits });

    if (result.kind === 'unknown') return null;
    if (result.kind === 'wrongDirection') {
        return (
            <View style={[styles.box, styles.boxWarning]} testID="phase-goal-wrong">
                <Text style={styles.warning}>{t(phase === 'cut' ? 'wrongCut' : 'wrongBulk', { weight: number(startWeight) })}</Text>
            </View>
        );
    }

    const { pace, reached, judgement, waysOut } = result;
    const isGood = waysOut === null;
    const place = placeOnScale(phase, reached.percentPerWeek);
    const partColors = [colors.track, colors.primary, colors.warning];
    // The app's limit says more than the pace, which is no longer the one that was asked for.
    let warning = t(phase === 'cut' ? 'tooFastCut' : 'tooFastBulk');
    if (pace.isBeyondLimit) warning = t(phase === 'cut' ? 'leastReached' : 'mostReached', { weight: number(reached.goalWeight) });

    const wayButton = (way: PhasePace, testID: string): ReactElement => (
        <Pressable style={styles.way} onPress={() => onWayOut(way)} accessibilityRole="button" testID={testID}>
            <Text style={styles.wayTitle}>{t('wayOut', { weight: number(way.goalWeight), weeks: Math.round(way.weeks) })}</Text>
            <Text style={styles.wayCalories}>{t('kcal', { calories: number(way.kcalPerDay, 0) })}</Text>
        </Pressable>
    );

    return (
        <View style={[styles.box, isGood ? null : styles.boxWarning]} testID={`phase-goal-${judgement}`}>
            <Text style={styles.calories} testID="phase-goal-calories">
                {t('kcal', { calories: number(reached.kcalPerDay, 0) })}
                <Text style={styles.perDay}> {t('perDay')}</Text>
            </Text>
            <Text style={styles.pace} testID="phase-goal-pace">
                {t('pace', { kg: formatSigned(reached.kgPerWeek, language, 2), percent: number(Math.abs(reached.percentPerWeek)) })}
            </Text>
            <View style={styles.scale} accessible accessibilityRole="image" accessibilityLabel={t(judgement)}>
                {SCALE_PARTS.map((part, index) => (
                    <View key={index} style={[styles.part, { flex: part, backgroundColor: partColors[index], opacity: index === 2 && isGood ? QUIET_PART : 1 }]} />
                ))}
                {/* As far as the scale reaches, the marker stays on it whole. */}
                <View style={styles.markerTrack} pointerEvents="none"><View style={[styles.marker, { left: `${place * 100}%` }]} /></View>
            </View>
            <View style={styles.names}>
                {(['gentle', 'good', 'tooFast'] as const).map((name, index) => <Text key={name} style={[styles.name, { flex: SCALE_PARTS[index] }]}>{t(name)}</Text>)}
            </View>
            {waysOut ? (
                <>
                    <Text style={[styles.warning, styles.warningBelow]} testID="phase-goal-warning">{warning} {t('realistic')}</Text>
                    <View style={styles.ways}>
                        {waysOut.moreWeeks ? wayButton(waysOut.moreWeeks, 'phase-goal-more-weeks') : null}
                        {wayButton(waysOut.nearerWeight, 'phase-goal-nearer')}
                    </View>
                </>
            ) : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    box: {
        padding: 16,
        borderRadius: LIST_ITEM_RADIUS,
        backgroundColor: colors.primarySoft,
    },
    boxWarning: {
        backgroundColor: colors.warningSoft,
    },
    calories: {
        ...TEXT.cardTitle,
        fontSize: 26,
        lineHeight: 30,
        color: colors.text,
    },
    perDay: {
        fontFamily: FONT_FAMILY.display600,
        fontSize: 16,
        color: colors.textSecondary,
    },
    pace: {
        ...TEXT.secondary,
        fontFamily: FONT_FAMILY.body700,
        color: colors.textSecondary,
        marginTop: 2,
        marginBottom: 16,
    },
    scale: {
        flexDirection: 'row',
        height: SCALE_HEIGHT,
    },
    part: {
        borderRadius: SCALE_HEIGHT / 2,
        marginHorizontal: 2,
    },
    markerTrack: {
        position: 'absolute',
        top: (SCALE_HEIGHT - MARKER_SIZE) / 2,
        left: 0,
        right: MARKER_SIZE,
    },
    marker: {
        position: 'absolute',
        width: MARKER_SIZE,
        height: MARKER_SIZE,
        borderRadius: MARKER_SIZE / 2,
        borderWidth: 5,
        borderColor: colors.surface,
        backgroundColor: colors.text,
    },
    names: {
        flexDirection: 'row',
        marginTop: 8,
    },
    name: {
        ...TEXT.label,
        textAlign: 'center',
        color: colors.textSecondary,
    },
    warning: {
        ...TEXT.link,
        lineHeight: 20,
        color: colors.warningText,
    },
    warningBelow: {
        marginTop: 14,
    },
    ways: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 10,
    },
    way: {
        ...smallSurface(colors),
        backgroundColor: colors.surface,
        borderWidth: SMALL_EDGE_WIDTH,
        flex: 1,
        minHeight: WAY_HEIGHT,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 6,
        paddingHorizontal: 4,
        borderRadius: LIST_ITEM_RADIUS,
    },
    wayTitle: {
        ...TEXT.link,
        textAlign: 'center',
        color: colors.text,
    },
    wayCalories: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
});

export default PhaseGoalResultBox;
