/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';
import { ACCENT_GRADIENT, PHASE_COLORS } from '@theme/colors';
import type { ThemeColors } from '@theme/colors';
import type { GoalPhase } from '@core/calculations';
import { formatDayMonthYear } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import { CalendarIcon, ChevronDownIcon } from '@features/dashboard/DashboardIcons';
import DatePickerModal from '@shared/DatePickerModal';
import PhasePickerModal from '@features/dashboard/PhasePickerModal';
import { isPhaseRunning, phaseProgress } from '@features/dashboard/phaseDates';
import { confirmAlert } from '@core/utils/confirmAlert';
import type { PhaseRange } from '@features/dashboard/phaseDates';
import strings from './PhaseIndicator.i18n';

const PHASE_ORDER: GoalPhase[] = ['bulk', 'cut', 'maintenance'];
const PROGRESS_BAR_HEIGHT = 8;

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
 * The current goal phase as a menu button, and a bar showing how far through
 * the phase's date range today is. The phase and both dates can be changed;
 * switching to another phase before the current one's end date asks first,
 * naming the daily target before and after.
 * @param props - Component props, see {@link PhaseIndicatorProps}
 * @returns The rendered indicator
 */
const PhaseIndicator = ({ phase, range, onPhaseChange, caloriesFor, onStartDateChange, onEndDateChange }: PhaseIndicatorProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
    const close = (): void => setOpenDialog(null);

    const progressPercent: `${number}%` = `${phaseProgress(range, new Date()) * 100}%`;
    const phaseOptions = PHASE_ORDER.map(id => ({ id, label: t(id), color: PHASE_COLORS[id] }));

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

    return (
        <View style={styles.container}>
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

            <View style={styles.progressCard}>
                <TouchableOpacity onPress={() => setOpenDialog('start')} accessibilityRole="button">
                    <Text style={styles.dateLabel}>{t('startDate')} <CalendarIcon color={colors.primaryText} /></Text>
                    <Text style={styles.dateValue}>{formatDayMonthYear(range.start, '/')}</Text>
                </TouchableOpacity>

                <View style={styles.progressBar}>
                    <Svg width="100%" height={PROGRESS_BAR_HEIGHT} style={styles.progressSvg}>
                        <Defs>
                            <LinearGradient id="progressGradient" x1="0" y1="0" x2="1" y2="0">
                                <Stop offset="0" stopColor={ACCENT_GRADIENT.cyan} />
                                <Stop offset="0.5" stopColor={ACCENT_GRADIENT.purple} />
                                <Stop offset="1" stopColor={ACCENT_GRADIENT.pink} />
                            </LinearGradient>
                        </Defs>
                        <Rect x="0" y="0" width="100%" height={PROGRESS_BAR_HEIGHT} rx="4" fill={colors.surfaceLight} />
                        <Rect x="0" y="0" width={progressPercent} height={PROGRESS_BAR_HEIGHT} rx="4" fill="url(#progressGradient)" />
                    </Svg>
                    {/* A dot marking today on the bar. */}
                    <View style={[styles.todayMarker, { left: progressPercent }]} />
                </View>

                <TouchableOpacity onPress={() => setOpenDialog('end')} style={styles.endDate} accessibilityRole="button">
                    <Text style={styles.dateLabel}>{t('endDate')} <CalendarIcon color={colors.primaryText} /></Text>
                    <Text style={styles.dateValue}>{formatDayMonthYear(range.end, '/')}</Text>
                </TouchableOpacity>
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

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
        marginBottom: 20,
    },
    phaseSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        paddingVertical: 16,
        paddingHorizontal: 24,
        marginBottom: 12,
        backgroundColor: colors.surface,
    },
    phaseLabel: {
        fontSize: 20,
        fontWeight: '600',
        marginRight: 8,
        color: colors.text,
    },
    progressCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderRadius: 12,
        padding: 16,
        backgroundColor: colors.surface,
    },
    dateLabel: {
        fontSize: 12,
        marginBottom: 2,
        color: colors.textSecondary,
    },
    dateValue: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.primaryText,
    },
    endDate: {
        alignItems: 'flex-end',
    },
    progressBar: {
        flex: 1,
        marginHorizontal: 12,
        height: 20,
        justifyContent: 'center',
        position: 'relative',
    },
    progressSvg: {
        position: 'absolute',
        top: 6,
    },
    todayMarker: {
        position: 'absolute',
        top: 4,
        width: 12,
        height: 12,
        borderRadius: 6,
        marginLeft: -6,
        borderWidth: 2,
        backgroundColor: colors.text,
        borderColor: colors.surface,
    },
});

export default PhaseIndicator;
