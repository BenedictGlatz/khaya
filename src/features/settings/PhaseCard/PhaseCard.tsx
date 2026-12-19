/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import Slider from '@react-native-community/slider';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import { createSettingsStyles } from '@features/settings/settingsStyles';
import { PHASE_PERCENT_LIMITS, phaseCalories, sliderPercent } from '@features/settings/phaseSettings';
import type { AdjustablePhase } from '@features/settings/phaseSettings';
import strings from './PhaseCard.i18n';
import { FONT_FAMILY } from '@theme/typography';

// Longest text the number fields take: "-50" plus a spare digit, as before.
const NUMBER_FIELD_MAX_LENGTH = 4;

/** Props of {@link PhaseCard}. */
export interface PhaseCardProps {
    phase: AdjustablePhase;
    /** What the percent field holds, possibly mid-edit. */
    percentText: string;
    /** The percent last stored, where the slider rests while the field is empty. */
    storedPercent: number;
    /** What the range-limiter field holds, possibly mid-edit. */
    rangeText: string;
    /** The user's TDEE, or null while the profile is incomplete. */
    tdee: number | null;
    onPercentTextChange: (text: string) => void;
    /** Stores a percent, from the slider (a number) or the field (its text). */
    onPercentCommit: (input: number | string) => void;
    onRangeTextChange: (text: string) => void;
    onRangeCommit: (text: string) => void;
}

/**
 * One adjustable phase: its percent as a field and a slider, what that means
 * in calories, and the range limiter below.
 *
 * The cut slider runs over positive numbers and is negated both ways, so
 * dragging right deepens the deficit just as it raises the surplus for bulk.
 * @param props - Component props, see {@link PhaseCardProps}
 * @returns The rendered card
 */
const PhaseCard = ({
    phase,
    percentText,
    storedPercent,
    rangeText,
    tdee,
    onPercentTextChange,
    onPercentCommit,
    onRangeTextChange,
    onRangeCommit,
}: PhaseCardProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors);

    const isCut = phase === 'cut';
    const limits = PHASE_PERCENT_LIMITS[phase];
    const currentPercent = sliderPercent(phase, percentText, storedPercent);

    // The slider shows the cut percent without its minus sign.
    const sliderSign = isCut ? -1 : 1;
    const sliderMinimum = isCut ? -limits.max : limits.min;
    const sliderMaximum = isCut ? -limits.min : limits.max;

    const renderCalorieLine = (): ReactElement => {
        if (tdee === null) {
            return <Text style={[shared.settingDescription, styles.calorieLine, styles.hint]}>{t('completeProfile')}</Text>;
        }
        const { total, change } = phaseCalories(tdee, currentPercent);
        const text = isCut
            ? t('calorieCalcDeficit', { calories: total, tdee, deficit: change })
            : t('calorieCalc', { calories: total, tdee, surplus: change });
        return <Text style={[shared.settingDescription, styles.calorieLine]}>{text}</Text>;
    };

    const label = isCut ? t('cutPercent') : t('bulkPercent');

    return (
        <View style={[shared.settingItem, styles.card]}>
            <View style={styles.headerRow}>
                <View style={styles.labelWrap}>
                    <Text style={shared.settingLabel}>{label}</Text>
                    <Text style={shared.settingDescription}>{t('appliedToTotalEnergy')}</Text>
                </View>
                <TextInput
                    value={percentText}
                    onChangeText={onPercentTextChange}
                    onBlur={() => onPercentCommit(percentText)}
                    onSubmitEditing={() => onPercentCommit(percentText)}
                    keyboardType="numeric"
                    style={shared.numberInput}
                    maxLength={NUMBER_FIELD_MAX_LENGTH}
                    accessibilityLabel={label}
                />
            </View>
            <Slider
                style={styles.slider}
                minimumValue={sliderMinimum}
                maximumValue={sliderMaximum}
                step={1}
                value={sliderSign * currentPercent}
                onValueChange={value => onPercentTextChange(String(Math.round(sliderSign * value)))}
                onSlidingComplete={value => onPercentCommit(sliderSign * value)}
                minimumTrackTintColor={colors.primary}
                maximumTrackTintColor={colors.surfaceLight}
                thumbTintColor={colors.text}
            />
            {renderCalorieLine()}

            <View style={styles.rangeSection}>
                <View style={styles.headerRow}>
                    <View style={styles.labelWrap}>
                        <Text style={[shared.settingLabel, styles.rangeLabel]}>{t('rangeLimiter')}</Text>
                        <Text style={shared.settingDescription}>{t('rangeLimiterDescription')}</Text>
                    </View>
                    <TextInput
                        value={rangeText}
                        onChangeText={onRangeTextChange}
                        onBlur={() => onRangeCommit(rangeText)}
                        onSubmitEditing={() => onRangeCommit(rangeText)}
                        keyboardType="numeric"
                        style={shared.numberInput}
                        maxLength={NUMBER_FIELD_MAX_LENGTH}
                        accessibilityLabel={`${label} ${t('rangeLimiter')}`}
                    />
                </View>
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        flexDirection: 'column',
        alignItems: 'stretch',
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    labelWrap: {
        flex: 1,
        marginRight: 12,
    },
    slider: {
        width: '100%',
        height: 36,
    },
    calorieLine: {
        marginTop: 8,
        textAlign: 'center',
    },
    hint: {
        fontStyle: 'italic',
    },
    rangeSection: {
        marginTop: 12,
        borderTopWidth: 1,
        borderTopColor: colors.surfaceLight,
        paddingTop: 12,
    },
    rangeLabel: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 14,
    },
});

export default PhaseCard;
