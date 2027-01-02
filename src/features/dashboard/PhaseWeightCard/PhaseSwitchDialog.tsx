/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { GoalPhase } from '@core/calculations';
import { formatDayMonthYear } from '@core/utils/dates';
import { PhaseIcon } from '@features/dashboard/DashboardIcons';
import phaseNames from '@features/dashboard/phaseNames.i18n';
import { useTranslations } from '@i18n/useTranslations';
import ConfirmModal from '@shared/ConfirmModal';
import { ChevronRightIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './PhaseWeightCard.i18n';

const ICON_SIZE = 26;
const ARROW_SIZE = 18;

/** Props of {@link PhaseSwitchDialog}. */
export interface PhaseSwitchDialogProps {
    /** The phase that still runs, and its last day. */
    phase: GoalPhase;
    end: Date;
    /** The phase chosen instead, or null while nothing is asked. */
    next: GoalPhase | null;
    caloriesFor: (phase: GoalPhase) => number;
    onConfirm: () => void;
    onCancel: () => void;
}

/**
 * Asks before a phase ends early, with what changes: the daily target, before and after.
 * @param props - Component props, see {@link PhaseSwitchDialogProps}
 * @returns The dialog
 */
const PhaseSwitchDialog = ({ phase, end, next, caloriesFor, onConfirm, onCancel }: PhaseSwitchDialogProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const { t: tPhase } = useTranslations(phaseNames);
    const styles = createStyles(colors);
    const calories = (value: number): string => Math.round(value).toLocaleString(language);
    return (
        <ConfirmModal
            visible={next !== null}
            icon={next ? <PhaseIcon phase={next} color={colors.primaryText} size={ICON_SIZE} /> : undefined}
            title={t('switchTitle')}
            message={t('switchMessage', { current: tPhase(phase), next: next ? tPhase(next) : '', end: formatDayMonthYear(end) })}
            confirmText={t('switchConfirm')}
            onConfirm={onConfirm}
            onCancel={onCancel}
            confirmTestID="phase-switch-confirm"
        >
            {next ? (
                <View style={styles.calorieChange} testID="phase-switch-calories">
                    <Text style={styles.caloriesBefore}>{calories(caloriesFor(phase))}</Text>
                    <ChevronRightIcon color={colors.textSecondary} size={ARROW_SIZE} />
                    <Text style={styles.caloriesAfter}>{t('kcal', { calories: calories(caloriesFor(next)) })}</Text>
                </View>
            ) : null}
        </ConfirmModal>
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
});

export default PhaseSwitchDialog;
