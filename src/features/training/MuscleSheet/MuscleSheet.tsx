/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { PLANNED_EXERCISE_LIMITS } from '@core/constants';
import { enduranceSources, fullExercisesFor, muscleSources, totalLoad, withExerciseAdded, withSetsBy } from '@core/training';
import type { Exercise, Muscle, MuscleSource, PlannedExercise, TrainingSplit } from '@core/training';
import BottomSheet from '@shared/BottomSheet';
import IconButton from '@shared/IconButton';
import { MinusIcon, PlusIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTrainingWords } from '../useTrainingWords';
import AddExerciseChip from './AddExerciseChip';
import MuscleEndurance from './MuscleEndurance';
import strings from './MuscleSheet.i18n';

const PERCENT = 100;
const ICON = 18;

/** Props of {@link MuscleSheet}. */
export interface MuscleSheetProps {
    visible: boolean;
    muscle: Muscle;
    /** The plan in use. */
    split: TrainingSplit;
    /** Every exercise by name. */
    catalogue: readonly Exercise[];
    /** Changes the plan, from what is stored at that moment. */
    onChange: (change: (split: TrainingSplit) => TrainingSplit) => void;
    onClose: () => void;
}

/**
 * Where the weekly sets of one muscle come from: the exercises of the plan that train it, whose sets can be changed right here,
 * and others that hit it fully, to add to a training. Endurance that demands it stands apart from the sets (ADR 0073).
 * @param props - Component props, see {@link MuscleSheetProps}
 * @returns The sheet
 */
const MuscleSheet = ({ visible, muscle, split, catalogue, onChange, onClose }: MuscleSheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const byId = new Map(catalogue.map(exercise => [exercise.id, exercise]));
    const sources = muscleSources(split, muscle, id => byId.get(id)?.muscles ?? {});
    const endurance = enduranceSources(split, muscle, byId);
    const others = fullExercisesFor(split, muscle, catalogue);
    const total = sources.reduce((sum, source) => sum + source.total, 0);

    const explain = ({ entry, share, times, total: makes, dayName }: MuscleSource): string => {
        const isTwice = sources.filter(other => other.entry.exerciseId === entry.exerciseId).length > 1;
        const parts = [
            share === 1 ? t('whole') : t('part', { percent: Math.round(share * PERCENT) }),
            ...(entry.drops > 0 ? [t('drops', { count: entry.drops })] : []),
            ...(times === 1 ? [] : [t('times', { times: words.setCount(times) })]),
            t('makes', { sets: words.setCount(makes) }),
        ].join(', ');
        // The same exercise in two trainings is told apart by theirs.
        return isTwice ? `${dayName}: ${parts}` : parts;
    };
    const renderSource = (source: MuscleSource, index: number): ReactElement => {
        const { entry } = source;
        const name = byId.get(entry.exerciseId)?.name ?? '';
        const step = (by: number): void => onChange(plan => withSetsBy(plan, entry.id, by, PLANNED_EXERCISE_LIMITS.sets));
        return (
            <View key={entry.id} style={[styles.source, index > 0 ? styles.divided : null]} testID={`muscle-source-${entry.exerciseId}`}>
                <View style={styles.words}>
                    <Text style={styles.name}>{name}</Text>
                    <Text style={styles.detail}>{explain(source)}</Text>
                </View>
                <IconButton haptic onPress={() => step(-1)} disabled={entry.sets <= 1} accessibilityLabel={t('fewer', { name })} testID={`muscle-${entry.exerciseId}-less`}>
                    <MinusIcon color={colors.text} size={ICON} />
                </IconButton>
                <Text style={styles.sets} testID={`muscle-${entry.exerciseId}-sets`}>{entry.sets}</Text>
                <IconButton haptic onPress={() => step(1)} disabled={entry.sets >= PLANNED_EXERCISE_LIMITS.sets} accessibilityLabel={t('more', { name })} testID={`muscle-${entry.exerciseId}-more`}>
                    <PlusIcon color={colors.text} size={ICON} />
                </IconButton>
            </View>
        );
    };
    const add = (dayId: string, planned: PlannedExercise): void => onChange(plan => withExerciseAdded(plan, dayId, planned));

    return (
        <BottomSheet visible={visible} onClose={onClose} testID="muscle-sheet">
            <View style={styles.header}>
                <Text style={[styles.title, styles.grow]} accessibilityRole="header" testID="muscle-title">{words.muscle(muscle)}</Text>
                <Text style={styles.title} testID="muscle-total">{words.setCount(total)}</Text>
            </View>
            <Text style={styles.subtitle}>{t(sources.length > 0 ? 'from' : endurance.length > 0 ? 'onlyEndurance' : 'none')}</Text>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {sources.map(renderSource)}
                {endurance.length > 0 ? <MuscleEndurance sources={endurance} total={totalLoad(split, muscle, byId)} /> : null}
                {others.length > 0 && split.days.length > 0 ? (
                    <>
                        <Text style={styles.heading}>{t('hits', { muscle: t(`the_${muscle}`) })}</Text>
                        <View style={styles.chips}>
                            {others.map(exercise => <AddExerciseChip key={exercise.id} exercise={exercise} days={split.days} onAdd={add} />)}
                        </View>
                    </>
                ) : null}
            </ScrollView>
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'baseline', gap: 12, paddingHorizontal: 20, paddingTop: 12 },
    title: { ...TEXT.section, fontSize: 24, lineHeight: 29, color: colors.text },
    grow: { flex: 1 },
    subtitle: { ...TEXT.secondary, fontFamily: TEXT.label.fontFamily, color: colors.textSecondary, paddingHorizontal: 20, paddingTop: 2 },
    scroll: { flexGrow: 0, flexShrink: 1 },
    content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
    source: { minHeight: 65, flexDirection: 'row', alignItems: 'center', gap: 4 },
    divided: { borderTopWidth: 1.5, borderTopColor: colors.line },
    words: { flex: 1, gap: 3, paddingVertical: 8, paddingRight: 6 },
    name: { ...TEXT.button, color: colors.text },
    detail: { ...TEXT.secondary, fontFamily: TEXT.label.fontFamily, color: colors.textSecondary },
    sets: { ...TEXT.section, fontSize: 20, lineHeight: 24, minWidth: 26, textAlign: 'center', color: colors.text },
    heading: { ...TEXT.link, color: colors.text, paddingTop: 18, paddingBottom: 10 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

export default MuscleSheet;
