/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { LIST_ITEM_PADDING, LIST_ITEM_RADIUS, SMALL_EDGE_WIDTH, smallSurface } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import i18n from '@i18n/i18n';
import Stepper from '@shared/Stepper';
import { PHASE_PERCENT_LIMITS, phaseCalories } from '@features/settings/phaseSettings';
import type { AdjustablePhase } from '@features/settings/phaseSettings';
import strings from './PhaseCard.i18n';

/** Props of {@link PhaseCard}. */
export interface PhaseCardProps {
    phase: AdjustablePhase;
    /** The phase's percent as shown, negative for a deficit. */
    percent: number;
    /** The user's TDEE, or null while the profile is incomplete. */
    tdee: number | null;
    /** The phase the user is in, outlined in the accent. */
    active: boolean;
    /** One tap on − (-1) or + (1). */
    onStep: (direction: 1 | -1) => void;
}

/**
 * One adjustable phase (#243): its name, its percent with − and +, and what
 * that means in calories. The phase the user is in is outlined in the accent.
 * @param props - Component props, see {@link PhaseCardProps}
 * @returns The rendered tile
 */
const PhaseCard = ({ phase, percent, tdee, active, onStep }: PhaseCardProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const limits = PHASE_PERCENT_LIMITS[phase];
    const label = phase === 'cut' ? t('cut') : t('bulk');
    const shown = percent > 0 ? `+${percent}` : String(percent).replace('-', '−');

    let calorieLine = t('completeProfile');
    if (tdee !== null) {
        const { total, change } = phaseCalories(tdee, percent);
        const numbers = { calories: total.toLocaleString(i18n.language), tdee: tdee.toLocaleString(i18n.language) };
        calorieLine = change < 0
            ? t('calorieCalcDeficit', { ...numbers, deficit: String(change).replace('-', '−') })
            : t('calorieCalc', { ...numbers, surplus: change });
    }

    return (
        <View style={[styles.tile, active ? styles.activeTile : null]} testID={`phase-card-${phase}`}>
            <View style={styles.header}>
                <Text style={styles.label}>{label}</Text>
                <Stepper
                    value={shown}
                    unit="%"
                    onDecrease={() => onStep(-1)}
                    onIncrease={() => onStep(1)}
                    decreaseLabel={t('less', { phase: label })}
                    increaseLabel={t('more', { phase: label })}
                    canDecrease={percent > limits.min}
                    canIncrease={percent < limits.max}
                    testID={`phase-percent-${phase}`}
                />
            </View>
            <Text style={styles.calories}>{calorieLine}</Text>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    tile: {
        ...smallSurface(colors),
        borderRadius: LIST_ITEM_RADIUS,
        padding: LIST_ITEM_PADDING + 2,
        gap: 8,
    },
    activeTile: {
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.primary,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    label: {
        ...TEXT.cardTitle,
        fontSize: 18,
        lineHeight: 22,
        color: colors.text,
    },
    calories: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
});

export default PhaseCard;
