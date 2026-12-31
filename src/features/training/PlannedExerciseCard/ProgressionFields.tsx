/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
    PROGRESSION_LIMITS, cycleWeekOf, estimateMaxFrom, highestPercentOf, inStepWith, maxForAll, newPercentProgression, newRepsProgression, progressionOf, proposeSets, withCycleLength, withCycleWeek,
    withProgression, withWeekRepeated,
} from '@core/training';
import type { PercentProgression, PlannedExercise, Progression, RepsProgression, Workout } from '@core/training';
import type { ISODate } from '@core/storage/types';
import { fromLocalISODate, startOfWeek, toLocalISODate } from '@core/utils/dates';
import Button from '@shared/Button';
import SegmentedControl from '@shared/SegmentedControl';
import Toggle from '@shared/Toggle';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import ProgressionNote from '../ProgressionNote';
import strings from '../progression.i18n';
import { useProgressionWords } from '../useProgressionWords';
import cardStrings from './PlannedExerciseCard.i18n';
import ValueTile from './ValueTile';

const FULL_PERCENT = 100;

/** What the progression of an exercise goes by, beside the exercise itself. */
export interface ProgressionContext {
    /** Every workout, the oldest first. */
    workouts: readonly Workout[];
    today: ISODate;
    /** The weekday weeks start on, 0 = Sunday. */
    weekStartDay: number;
    /** Applies a change to every planned exercise of the plan; it leaves alone those it is not about. */
    onChangeAll: (change: (entry: PlannedExercise) => PlannedExercise) => void;
}

/** Props of {@link ProgressionFields}. */
export interface ProgressionFieldsProps extends ProgressionContext {
    entry: PlannedExercise;
    /** The exercise's name. */
    name: string;
    onChange: (entry: PlannedExercise) => void;
}

/**
 * How an exercise gets harder: off, reps before weight, or a percent cycle, with the fields of the chosen one.
 * @param props - Component props, see {@link ProgressionFieldsProps}
 * @returns The choice and its fields
 */
const ProgressionFields = ({ entry, name, onChange, workouts, today, weekStartDay, onChangeAll }: ProgressionFieldsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { t: tCard } = useTranslations(cardStrings);
    const { number } = useProgressionWords();
    const progression = progressionOf(entry);
    // The values most people leave as they are stay out of sight until asked for.
    const [isAdjusting, setIsAdjusting] = useState(false);
    // What was set before another kind was chosen, for a change of mind.
    const [before, setBefore] = useState<Partial<Record<Progression['kind'], Progression>>>({});

    const set = (next: Progression | null): void => onChange(withProgression(entry, next));
    const choose = (kind: Progression['kind'] | 'off'): void => {
        if (kind === (progression?.kind ?? 'off')) return;
        if (progression) setBefore({ ...before, [progression.kind]: progression });
        if (kind === 'off') return set(null);
        const usual = kind === 'reps'
            ? newRepsProgression(entry.reps)
            : newPercentProgression(estimateMaxFrom(workouts, entry.exerciseId, PROGRESSION_LIMITS.max.step) ?? 0, toLocalISODate(startOfWeek(fromLocalISODate(today), weekStartDay)));
        set(before[kind] ?? usual);
    };

    const tile = (id: string, label: string, value: number, limits: { min: number; max: number; step: number }, to: (value: number) => void, more: { shown?: string; canType?: boolean } = {}): ReactElement => (
        <ValueTile
            label={label}
            value={more.shown ?? number(value)}
            onLess={() => to(Math.max(limits.min, value - limits.step))}
            onMore={() => to(Math.min(limits.max, value + limits.step))}
            canLess={value > limits.min}
            canMore={value < limits.max}
            lessLabel={tCard('fewer', { what: label })}
            moreLabel={tCard('more', { what: label })}
            onType={more.canType ? typed => to(Math.min(limits.max, typed)) : undefined}
            isDecimal={more.canType}
            testID={`progression-${id}`}
        />
    );

    const renderReps = (reps: RepsProgression): ReactElement => (
        <>
            <View style={styles.row}>
                {tile('min', t('min'), reps.min, PROGRESSION_LIMITS.reps, min => set({ ...reps, min, max: Math.max(min, reps.max) }))}
                {tile('max', t('max'), reps.max, PROGRESSION_LIMITS.reps, max => set({ ...reps, max, min: Math.min(max, reps.min) }))}
            </View>
            {tile('step', t('step'), reps.step, PROGRESSION_LIMITS.kg, step => set({ ...reps, step }))}
        </>
    );

    const renderPercent = (cycle: PercentProgression): ReactElement => {
        const now = cycleWeekOf(cycle, today);
        const highest = highestPercentOf(cycle);
        const proposal = proposeSets(entry, workouts, today);
        const { max, start, increase, weeks, kg } = PROGRESSION_LIMITS;
        const moveTo = (week: number): void => onChangeAll(inStepWith(cycle, today, other => withCycleWeek(other, week, today)));
        const shownWeek = now.isDeload ? t('deloadWeek') : t('weekOf', { week: now.week, weeks: cycle.weeks });
        return (
            <>
                {tile('calculation-max', t('calculationMax'), cycle.max, max, next => onChangeAll(maxForAll(entry, next, today)), { shown: cycle.max > 0 ? undefined : '', canType: true })}
                {tile('week', t('week'), now.week, { min: 1, max: cycle.weeks + 1, step: 1 }, moveTo, { shown: shownWeek })}
                <Text style={styles.about} testID="progression-now">{proposal ? t(now.isDeload ? 'nowDeload' : 'now', { kg: number(now.kg), percent: number(now.percent), max: number(cycle.max) }) : t('noMax')}</Text>
                {highest > FULL_PERCENT ? <Text style={styles.warning} testID="progression-over">{t('over', { percent: number(highest) })}</Text> : null}
                <Button compact variant="secondary" title={t(isAdjusting ? 'adjustDone' : 'adjust')} onPress={() => setIsAdjusting(!isAdjusting)} testID="progression-adjust" />
                {isAdjusting ? (
                    <>
                        <View style={styles.row}>
                            {tile('start', t('start'), cycle.start, start, next => set({ ...cycle, start: next }))}
                            {tile('increase', t('increase'), cycle.increase, increase, next => set({ ...cycle, increase: next }))}
                        </View>
                        <View style={styles.row}>
                            {tile('weeks', t('weeks'), cycle.weeks, weeks, next => set(withCycleLength(cycle, next, today)))}
                            {tile('rounding', t('rounding'), cycle.rounding, kg, rounding => set({ ...cycle, rounding }))}
                        </View>
                        <View style={styles.repeat}>
                            <Text style={styles.repeatLabel}>{t('repeat')}</Text>
                            <Toggle value={now.isRepeated} onValueChange={isOn => onChangeAll(inStepWith(cycle, today, other => withWeekRepeated(other, isOn, today)))} label={t('repeat')} testID="progression-repeat" />
                        </View>
                        <Button compact variant="outline" title={t('restart')} onPress={() => moveTo(1)} testID="progression-restart" />
                        <Text style={styles.about}>{t('together')}</Text>
                    </>
                ) : null}
            </>
        );
    };

    return (
        <View style={styles.fields}>
            <Text style={styles.title}>{t('title')}</Text>
            <SegmentedControl
                stretch
                isLarge
                options={[
                    { value: 'off', label: t('off'), testID: 'progression-off' },
                    { value: 'reps', label: t('repsShort'), testID: 'progression-reps' },
                    { value: 'percent', label: t('percentShort'), testID: 'progression-percent' },
                ]}
                selected={progression?.kind ?? 'off'}
                onSelect={choose}
            />
            {progression ? (
                <>
                    <View>
                        <Text style={styles.name}>{t(`${progression.kind}Name`)}</Text>
                        <Text style={styles.about}>{t(`${progression.kind}About`)}</Text>
                    </View>
                    <ProgressionNote entry={entry} name={name} workouts={workouts} today={today} onChangeAll={onChangeAll} />
                    {progression.kind === 'reps' ? renderReps(progression) : renderPercent(progression)}
                </>
            ) : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    fields: { gap: 8, paddingTop: 10 },
    title: { ...TEXT.button, color: colors.text, paddingHorizontal: 4 },
    row: { flexDirection: 'row', gap: 8 },
    about: { ...TEXT.secondary, color: colors.textSecondary, paddingHorizontal: 4 },
    name: { ...TEXT.button, color: colors.text, paddingHorizontal: 4 },
    warning: { ...TEXT.secondary, color: colors.warningText, paddingHorizontal: 4 },
    repeat: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 4, paddingVertical: 4 },
    repeatLabel: { ...TEXT.button, flexShrink: 1, color: colors.text },
});

export default ProgressionFields;
