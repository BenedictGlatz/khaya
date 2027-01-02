/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PLANNED_EXERCISE_LIMITS } from '@core/constants';
import { HOLD_LIMITS, HOLD_REST_LIMITS, REST_LIMITS, TIME_LIMITS, formatRest, measureOfEntry, progressionOf, suggestedRestOf, toMinutes, toSeconds, withSetUnit } from '@core/training';
import type { Exercise, PlannedExercise, SetUnit } from '@core/training';
import SegmentedControl from '@shared/SegmentedControl';
import StudyNote from '@shared/StudyNote';
import Toggle from '@shared/Toggle';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import ProgressionFields from './ProgressionFields';
import type { ProgressionContext } from './ProgressionFields';
import ValueTile from './ValueTile';
import strings from './PlannedExerciseCard.i18n';

const COLUMNS = 2;
const SECONDS_PER_MINUTE = 60;

/** Props of {@link ExerciseFields}. */
export interface ExerciseFieldsProps {
    entry: PlannedExercise;
    /** Its exercise, or undefined when that was deleted. */
    exercise: Exercise | undefined;
    name: string;
    onChange: (entry: PlannedExercise) => void;
    /** What its progression goes by. */
    progress: ProgressionContext;
}

/**
 * What can be set for an exercise of a training: for strength and stretching reps or time, for cardio the minutes, for
 * boxing the rounds, each value in a tile.
 * @param props - Component props, see {@link ExerciseFieldsProps}
 * @returns The fields
 */
const ExerciseFields = ({ entry, exercise, name, onChange, progress }: ExerciseFieldsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const measure = measureOfEntry(entry, exercise?.measure ?? 'sets');
    const isStretch = exercise?.sport === 'stretching';
    const hasUnits = measure === 'sets' || measure === 'holds';
    const seconds = entry.seconds ?? 0;
    const suggestedRest = suggestedRestOf(entry, exercise?.muscles ?? {});
    const rest = entry.restSeconds ?? suggestedRest;
    const isShortRest = measure === 'holds' || isStretch;
    const restLimits = isShortRest ? HOLD_REST_LIMITS : REST_LIMITS;
    // The suggested rest is not stored, so it follows the suggestion again.
    const setRest = (next: number): void => {
        const { restSeconds: _before, ...others } = entry;
        onChange(next === suggestedRest ? others : { ...others, restSeconds: next });
    };
    const setUnit = (by: SetUnit): void => {
        const switched = withSetUnit(entry, by);
        // A stretch rests as long in either, also one of the user's own, whose suggestion would be that of strength.
        const isRestChanged = isStretch && suggestedRestOf(switched, {}) !== suggestedRest;
        onChange(isRestChanged ? { ...switched, restSeconds: rest } : switched);
    };
    const eachSide = entry.eachSide ?? exercise?.eachSide ?? false;

    // A value that goes up and down by a step within its limits.
    const tile = (id: string, label: string, value: number, limits: { min: number; max: number; step: number }, set: (value: number) => void, shown = String(value), onType?: (value: number) => void): ReactElement => (
        <ValueTile
            key={id}
            label={label}
            value={shown}
            onLess={() => set(Math.max(limits.min, value - limits.step))}
            onMore={() => set(Math.min(limits.max, value + limits.step))}
            canLess={value > limits.min}
            canMore={value < limits.max}
            lessLabel={t('fewer', { what: label })}
            moreLabel={t('more', { what: label })}
            onType={onType}
            testID={`planned-${id}`}
        />
    );
    // A range of reps stands in the progression's own fields.
    const hasRange = progressionOf(entry)?.kind === 'reps';
    const { sets, reps, drops } = PLANNED_EXERCISE_LIMITS;
    const setsTile = tile('sets', t(measure === 'rounds' ? 'rounds' : 'sets'), entry.sets, { min: measure === 'sets' ? 0 : 1, max: sets, step: 1 }, next => onChange({ ...entry, sets: next }));
    const setReps = (next: number): void => onChange({ ...entry, reps: Math.min(reps, next) });
    const setMinutes = (next: number): void => onChange({ ...entry, seconds: toSeconds(next) });
    const setSeconds = (next: number): void => onChange({ ...entry, seconds: next });
    const restTile = tile('rest', t('rest'), rest, restLimits, setRest, formatRest(rest));
    const sideTile = (
        <View key="side" style={styles.side}>
            <Text style={styles.sideLabel}>{t('eachSide')}</Text>
            <Toggle value={eachSide} onValueChange={next => onChange({ ...entry, eachSide: next })} label={t('eachSide')} testID="planned-each-side" />
        </View>
    );
    const setPartner = (next: boolean): void => {
        const { withPartner: _before, ...others } = entry;
        onChange(next ? { ...others, withPartner: true } : others);
    };
    const partnerTile = (
        <View key="partner" style={styles.side}>
            <Text style={styles.sideLabel}>{t('withPartner')}</Text>
            <Toggle value={entry.withPartner === true} onValueChange={setPartner} label={t('withPartner')} testID="planned-with-partner" />
        </View>
    );
    const repsTile = tile('reps', t('reps'), entry.reps, { min: 0, max: reps, step: 1 }, setReps, entry.reps > 0 ? String(entry.reps) : '', setReps);
    const minutes = Math.round(toMinutes(seconds));
    const tiles = {
        sets: isStretch ? [setsTile, repsTile, restTile, sideTile] : [setsTile, ...(hasRange ? [] : [repsTile]), tile('drops', t('drops'), entry.drops, { min: 0, max: drops, step: 1 }, next => onChange({ ...entry, drops: next })), restTile],
        holds: [setsTile, tile('hold', t('holdLength'), seconds, HOLD_LIMITS, setSeconds), restTile, sideTile],
        rounds: [setsTile, tile('round', t('roundLength'), seconds, { min: TIME_LIMITS.minSeconds, max: TIME_LIMITS.maxSeconds, step: TIME_LIMITS.step }, setSeconds, formatRest(seconds)), restTile, partnerTile],
        minutes: [tile('minutes', t('length'), minutes, { min: 1, max: TIME_LIMITS.maxSeconds / SECONDS_PER_MINUTE, step: 1 }, setMinutes, minutes > 0 ? String(minutes) : '', setMinutes)],
    }[measure];

    return (
        <View style={styles.fields}>
            {hasUnits ? (
                <SegmentedControl
                    stretch
                    isLarge
                    options={[{ value: 'time', label: t('time'), testID: 'planned-by-time' }, { value: 'reps', label: t('reps'), testID: 'planned-by-reps' }]}
                    selected={measure === 'holds' ? 'time' : 'reps'}
                    onSelect={by => { if ((measure === 'holds') !== (by === 'time')) setUnit(by); }}
                />
            ) : null}
            {Array.from({ length: Math.ceil(tiles.length / COLUMNS) }, (_, row) => <View key={row} style={styles.row}>{tiles.slice(row * COLUMNS, (row + 1) * COLUMNS)}</View>)}
            {measure === 'rounds' && entry.withPartner ? <Text style={styles.hint} testID="planned-partner-hint">{t('partnerHint', { rest: formatRest(rest) })}</Text> : null}
            {measure === 'sets' && !isStretch ? <StudyNote topic="rest" /> : null}
            {measure === 'sets' && !isStretch && entry.sets > 0 ? <ProgressionFields entry={entry} name={name} onChange={onChange} {...progress} /> : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    fields: { gap: 8 },
    row: { flexDirection: 'row', gap: 8 },
    hint: { ...TEXT.secondary, color: colors.textSecondary, paddingHorizontal: 4 },
    side: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, backgroundColor: colors.surfaceLight, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
    sideLabel: { ...TEXT.button, flexShrink: 1, color: colors.text },
});

export default ExerciseFields;
