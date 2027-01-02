/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { DRAG_LONG_PRESS_MS } from '@core/constants';
import { measureOfEntry, progressionOf, toMinutes } from '@core/training';
import type { BodyPart, Exercise, PlannedExercise, SetsStatus } from '@core/training';
import type { DragReorder } from '@shared/useDragReorder';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_RADIUS, MIN_TOUCH_TARGET, SMALL_EDGE_WIDTH, listItemSurface } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import DragGrip from '../DragGrip';
import { muscleOf, placeOf } from '../ExerciseBrowser/exercisePlaces';
import ExercisePicture from '../ExercisePicture';
import { useTrainingWords } from '../useTrainingWords';
import ExerciseFields from './ExerciseFields';
import type { ProgressionContext } from './ProgressionFields';
import { splitName } from './splitName';
import strings from './PlannedExerciseCard.i18n';

/** Props of {@link PlannedExerciseCard}. */
export interface PlannedExerciseCardProps {
    entry: PlannedExercise;
    /** Its exercise, or undefined when that was deleted. */
    exercise: Exercise | undefined;
    name: string;
    /** How well the plan trains each part of the body in a week: the picture of the exercise's muscle has that colour. */
    statusOf: ReadonlyMap<BodyPart, SetsStatus>;
    /** Shows the fields to change it. */
    isOpen: boolean;
    onToggle: () => void;
    onChange: (entry: PlannedExercise) => void;
    /** What its progression goes by. */
    progress: ProgressionContext;
    /** Its place in the list, from 0, and what drags the list's cards. */
    index: number;
    drag: DragReorder;
    /** Called when it is picked up. */
    onPickUp: () => void;
    /** Moves it one place up (-1) or down (1), for screen readers. */
    onMove: (by: number) => void;
    onRemove: () => void;
}

/**
 * An exercise of a training: the muscle it is for in the colour of its week, its name and what is planned. A tap opens the fields to change it and to
 * take it out; the grip, or a long press, picks it up to drag it to another place.
 * @param props - Component props, see {@link PlannedExerciseCardProps}
 * @returns The card
 */
const PlannedExerciseCard = ({ entry, exercise, name, statusOf, isOpen, onToggle, onChange, progress, index, drag, onPickUp, onMove, onRemove }: PlannedExerciseCardProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const { title, detail } = splitName(name);

    const measure = measureOfEntry(entry, exercise?.measure ?? 'sets');
    const minutes = words.minutes(toMinutes(entry.seconds ?? 0));
    const progression = progressionOf(entry);
    const reps = progression?.kind === 'reps' && progression.min < progression.max ? `${progression.min}–${progression.max}` : entry.reps;
    const setsAndReps = entry.sets > 0 ? `${entry.sets} × ${reps}${entry.drops > 0 ? ` + ${entry.drops}` : ''}` : '–';
    const summary = { sets: setsAndReps, minutes, rounds: `${entry.sets} × ${minutes}`, holds: `${entry.sets} × ${words.seconds(entry.seconds ?? 0)}` }[measure];
    const isEachSide = (measure === 'sets' || measure === 'holds') && (entry.eachSide ?? exercise?.eachSide ?? false);
    const details = [...(detail ? [detail] : []), ...(isEachSide ? [t('eachSideDetail')] : []), ...(measure === 'rounds' && entry.withPartner ? [t('withPartnerDetail')] : [])].join(' · ');

    const pickUp = (): void => {
        onPickUp();
        drag.start(index);
    };

    return (
        <Animated.View onLayout={drag.rowLayout(index)} style={[styles.card, isOpen || drag.draggedIndex === index ? styles.marked : null, drag.rowMotion(index)]}>
            <View style={styles.row}>
                <Pressable
                    style={styles.head}
                    onPress={onToggle}
                    onLongPress={pickUp}
                    onPressIn={drag.pressIn}
                    onPressOut={drag.release}
                    delayLongPress={DRAG_LONG_PRESS_MS}
                    accessibilityRole="button"
                    aria-expanded={isOpen}
                    testID={`planned-${entry.exerciseId}`}
                >
                    <ExercisePicture place={exercise ? placeOf(exercise) : 'other'} stretchArea={exercise?.area} shape="row" statusOf={statusOf} muscle={exercise && muscleOf(exercise)} />
                    <View style={styles.words}>
                        <Text selectable={false} style={styles.name}>{title}</Text>
                        {details ? <Text selectable={false} style={styles.detail}>{details}</Text> : null}
                    </View>
                    <Text selectable={false} style={styles.summary} accessibilityLabel={entry.sets > 0 ? summary : t('noSets')} testID={`planned-${entry.exerciseId}-summary`}>{summary}</Text>
                </Pressable>
                <DragGrip label={t('move', { name: title })} upLabel={t('moveUp')} downLabel={t('moveDown')} onPickUp={pickUp} onRelease={drag.release} onMove={onMove} testID={`planned-${entry.exerciseId}-grip`} />
            </View>
            {isOpen ? (
                <View style={styles.open}>
                    <ExerciseFields entry={entry} exercise={exercise} name={name} onChange={onChange} progress={progress} />
                    <Pressable style={styles.remove} onPress={onRemove} accessibilityRole="button" testID="planned-remove">
                        <Text style={styles.removeText}>{t('remove')}</Text>
                    </Pressable>
                </View>
            ) : null}
        </Animated.View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    // Opaque, so that a dragged card covers those it passes.
    card: { ...listItemSurface(colors, isDarkMode), borderRadius: LIST_ITEM_RADIUS, borderWidth: SMALL_EDGE_WIDTH, borderColor: colors.edge, paddingLeft: 10 },
    marked: { borderColor: colors.primaryText },
    row: { flexDirection: 'row', alignItems: 'center' },
    head: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 80, userSelect: 'none' },
    words: { flex: 1 },
    name: { ...TEXT.listItem, color: colors.text },
    detail: { ...TEXT.secondary, color: colors.textMuted },
    summary: { fontFamily: FONT_FAMILY.display600, fontSize: 19, color: colors.text },
    // As far from the right as the picture is from the left.
    open: { paddingRight: 10 },
    remove: { minHeight: MIN_TOUCH_TARGET + 4, alignItems: 'center', justifyContent: 'center' },
    removeText: { ...TEXT.link, color: colors.errorText },
});

export default PlannedExerciseCard;
