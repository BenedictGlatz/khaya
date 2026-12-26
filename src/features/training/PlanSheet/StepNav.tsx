/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import type { PlanStep } from './PlanSheet';
import strings from './PlanSheet.i18n';

const STEPS: readonly PlanStep[] = ['plan', 'flow', 'day', 'exercises'];

/** Props of {@link StepNav}. */
export interface StepNavProps {
    current: PlanStep;
    /** Whether there is something to see at a step: without a plan there is no training. */
    canOpen: (step: PlanStep) => boolean;
    onStep: (step: PlanStep) => void;
}

/**
 * The four steps at the top of the sheet, each a button; those reached are in the accent.
 * @param props - Component props, see {@link StepNavProps}
 * @returns The bar
 */
const StepNav = ({ current, canOpen, onStep }: StepNavProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const reached = STEPS.indexOf(current);
    return (
        <View style={styles.bar} accessibilityRole="tablist" accessibilityLabel={t('steps')}>
            {STEPS.map((step, index) => (
                <Pressable key={step} style={styles.step} onPress={() => onStep(step)} disabled={!canOpen(step)} accessibilityRole="tab" aria-selected={step === current} testID={`plan-step-${step}`}>
                    <View style={[styles.line, index <= reached ? styles.lineReached : null]} />
                    <Text style={[styles.name, index < reached ? styles.nameReached : null, step === current ? styles.nameCurrent : null]} numberOfLines={1}>{t(`step_${step}`)}</Text>
                </Pressable>
            ))}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    bar: { flexDirection: 'row', gap: 6, paddingHorizontal: 20, paddingTop: 12 },
    step: { flex: 1, gap: 6, paddingTop: 6, paddingBottom: 8, minHeight: 44 },
    line: { height: 6, borderRadius: 3, backgroundColor: colors.track },
    lineReached: { backgroundColor: colors.primary },
    name: { ...TEXT.link, fontSize: 14, color: colors.textMuted },
    nameReached: { color: colors.textSecondary },
    nameCurrent: { color: colors.text },
});

export default StepNav;
