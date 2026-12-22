/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { kcalPerDayFor, rateKgPerWeek, ratePercentPerWeek } from '@core/calculations';
import type { GoalPhase, RateUnit, TrackerMode } from '@core/calculations';
import { formatSigned } from '@core/utils/signedNumber';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import SegmentedControl from '@shared/SegmentedControl';
import Stepper from '@shared/Stepper';
import { createSettingsStyles, settingsPageStyles } from '@features/settings/settingsStyles';
import type { SettingsState } from '@features/settings/SettingsScreen/useSettings';
import strings from './SmartTrackerSection.i18n';
import SettingHint from '@shared/SettingHint';
import StudyNote from '@shared/StudyNote';

const MODES: readonly TrackerMode[] = ['off', 'confirm', 'auto'];
const PHASES: readonly GoalPhase[] = ['bulk', 'maintenance', 'cut'];
const UNITS: readonly RateUnit[] = ['percent', 'kg'];
const KCAL_ROUNDING = 10;

/** Props of {@link SmartTrackerSection}. */
export interface SmartTrackerSectionProps {
    settings: SettingsState;
}

/**
 * The smart calorie target's settings (#316): off, asking first or automatic,
 * and each phase's pace per week, in % of the body weight or in kg. Beside the
 * chosen unit it shows the other and the kcal a day the pace stands for.
 * @param props - Component props, see {@link SmartTrackerSectionProps}
 * @returns The section
 */
const SmartTrackerSection = ({ settings }: SmartTrackerSectionProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const { smartTracker, weight } = settings;

    // A signed number with two decimals, in the user's language.
    const signed = (value: number, decimals = 2): string => formatSigned(value, language, decimals);

    // The other unit and the kcal a day a pace stands for; with no weight yet, only what needs none.
    const equivalent = (phase: GoalPhase): string | null => {
        if (weight === null) return null;
        const rate = smartTracker.rates[phase];
        const kgPerWeek = rateKgPerWeek(rate, weight);
        const kcal = signed(Math.round(kcalPerDayFor(kgPerWeek) / KCAL_ROUNDING) * KCAL_ROUNDING, 0);
        return rate.unit === 'percent'
            ? t('equivalentKg', { kg: signed(kgPerWeek), kcal })
            : t('equivalentPercent', { percent: signed(ratePercentPerWeek(rate, weight)), kcal });
    };

    return (
        <View style={settingsPageStyles.section} testID="smart-tracker">
            <SectionHeader title={t('title')} />
            <Card style={styles.card}>
                <SettingHint style={styles.description}>{t('description')}</SettingHint>
                <SegmentedControl
                    options={MODES.map(mode => ({ value: mode, label: t(mode), testID: `smart-tracker-${mode}` }))}
                    selected={smartTracker.mode}
                    onSelect={settings.setTrackerMode}
                    stretch
                />
                {smartTracker.mode !== 'off' ? (
                    <View>
                        <Text style={styles.pace}>{t('pace')}</Text>
                        <StudyNote topic="pace" />
                        {PHASES.map((phase, index) => {
                            const rate = smartTracker.rates[phase];
                            const other = equivalent(phase);
                            return (
                                <View key={phase} style={[styles.phase, index > 0 ? shared.cardRowDivider : null]}>
                                    <View style={styles.line}>
                                        <Text style={[shared.cardRowTitle, styles.grow]}>{t(phase)}</Text>
                                        <Stepper
                                            value={signed(rate.value)}
                                            unit={t(rate.unit === 'percent' ? 'percentUnit' : 'kgUnit')}
                                            onDecrease={() => settings.stepTrackerRate(phase, -1)}
                                            onIncrease={() => settings.stepTrackerRate(phase, 1)}
                                            decreaseLabel={t('less', { phase: t(phase) })}
                                            increaseLabel={t('more', { phase: t(phase) })}
                                            testID={`smart-tracker-rate-${phase}`}
                                        />
                                    </View>
                                    <View style={styles.line}>
                                        <Text style={[styles.equivalent, styles.grow]} testID={`smart-tracker-equivalent-${phase}`}>
                                            {other ?? ''}
                                        </Text>
                                        <SegmentedControl
                                            options={UNITS.map(unit => ({ value: unit, label: t(unit), testID: `smart-tracker-unit-${phase}-${unit}` }))}
                                            selected={rate.unit}
                                            onSelect={unit => settings.setTrackerUnit(phase, unit)}
                                            tone="quiet"
                                        />
                                    </View>
                                </View>
                            );
                        })}
                    </View>
                ) : null}
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        gap: 14,
    },
    description: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    pace: {
        ...TEXT.label,
        color: colors.textSecondary,
        marginBottom: 4,
    },
    phase: {
        paddingVertical: 12,
        gap: 8,
    },
    line: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    grow: {
        flex: 1,
    },
    equivalent: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
});

export default SmartTrackerSection;
