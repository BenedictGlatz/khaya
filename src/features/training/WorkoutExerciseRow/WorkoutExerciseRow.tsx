/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { stateOfExercise } from '@core/training';
import type { Exercise, LoggedExercise } from '@core/training';
import { CheckIcon, ChevronDownIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_RADIUS, listItemSurface } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import { placeOf } from '../ExerciseBrowser/exercisePlaces';
import ExercisePicture from '../ExercisePicture';
import RestRing from '../RestTimer/RestRing';
import { useTrainingWords } from '../useTrainingWords';
import strings from './WorkoutExerciseRow.i18n';

const STATE_WIDTH = 34;
const RING_LINE = 5;

/** Props of {@link WorkoutExerciseRow}. */
export interface WorkoutExerciseRowProps {
    exercise: LoggedExercise;
    /** What it is, for its picture; undefined when it was deleted. */
    kind: Exercise | undefined;
    onOpen: () => void;
}

/**
 * An exercise of the workout that is not being done right now. One still to do says what is planned, one begun how far it is; one that
 * is done steps back, without a card and without colour.
 * @param props - Component props, see {@link WorkoutExerciseRowProps}
 * @returns The row
 */
const WorkoutExerciseRow = ({ exercise, kind, onOpen }: WorkoutExerciseRowProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const { name, sets, measure = 'sets' } = exercise;
    const state = stateOfExercise(exercise);
    const isDone = state === 'done';

    // Both sides of a set count once.
    const all = sets.filter(({ side }) => side !== 'right');
    const doneCount = sets.filter(({ at }) => at !== null).length / (all.length < sets.length ? 2 : 1);
    const planned = (): string => {
        const plain = all.filter(({ drop }) => !drop);
        const drops = all.length - plain.length;
        const reps = plain.map(set => set.reps);
        const [least, most] = [Math.min(...reps), Math.max(...reps)];
        const amount = measure === 'sets' ? `${plain.length} × ${least === most ? most : `${least}–${most}`}` : words.loggedSets(all, measure);
        return drops > 0 ? `${amount} ${t('drops', { count: drops })}` : amount;
    };
    const detail = {
        open: planned,
        begun: () => t(measure === 'rounds' ? 'begunRounds' : 'begunSets', { done: Math.floor(doneCount), total: all.length }),
        done: () => words.loggedSets(sets.filter(({ at }) => at !== null), measure),
    }[state]();

    return (
        <Pressable
            style={isDone ? styles.done : styles.card}
            onPress={onOpen}
            accessibilityRole="button"
            accessibilityLabel={isDone ? `${t('done', { name })}, ${detail}` : `${name}, ${detail}`}
            aria-expanded={false}
            testID={`workout-${exercise.exerciseId}-open`}
        >
            <ExercisePicture place={kind ? placeOf(kind) : 'other'} stretchArea={kind?.area} shape={isDone ? 'done' : 'row'} />
            <View style={[styles.texts, isDone ? styles.textsDone : null]}>
                <Text style={[styles.name, isDone ? styles.nameDone : null]}>{name}</Text>
                {sets.length > 0 ? <Text style={[styles.detail, isDone ? styles.detailDone : null]} numberOfLines={2}>{detail}</Text> : null}
            </View>
            <View style={styles.state}>
                {state === 'open' ? <ChevronDownIcon color={colors.textMuted} size={20} strokeWidth={2.6} /> : null}
                {state === 'begun' ? <RestRing left={doneCount / all.length} radius={(STATE_WIDTH - 1 - RING_LINE) / 2} line={RING_LINE} size={STATE_WIDTH} /> : null}
                {isDone ? <CheckIcon color={colors.textMuted} size={20} strokeWidth={3} /> : null}
            </View>
        </Pressable>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    card: { ...listItemSurface(colors, isDarkMode), borderRadius: LIST_ITEM_RADIUS, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76, paddingLeft: 10, paddingRight: 16 },
    done: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingLeft: 18, paddingRight: 18 },
    texts: { flex: 1 },
    // Under the names of the cards, whose pictures are wider.
    textsDone: { marginLeft: 8 },
    name: { ...TEXT.listItem, color: colors.text },
    nameDone: { ...TEXT.button, color: colors.textMuted },
    detail: { ...TEXT.label, fontSize: 15, lineHeight: 20, color: colors.textSecondary },
    detailDone: { fontSize: 14, lineHeight: 18, color: colors.textMuted },
    state: { width: STATE_WIDTH, alignItems: 'center' },
});

export default WorkoutExerciseRow;
