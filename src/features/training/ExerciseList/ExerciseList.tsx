/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { DEFAULT_SPORT, MUSCLE_GROUPS, MUSCLES_OF_GROUP, mainMuscleOf, sportsOf } from '@core/training';
import type { Exercise, MuscleGroup } from '@core/training';
import { matchesSearch } from '@core/utils/search';
import FilterChips from '@shared/FilterChips';
import type { FilterChip } from '@shared/FilterChips';
import SearchField from '@shared/SearchField';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET, PAGE_PADDING } from '@theme/surfaces';
import { useTrainingWords } from '../useTrainingWords';
import strings from './ExerciseList.i18n';

type GroupFilter = 'all' | MuscleGroup | 'other';

/** The exercises under one heading. */
interface Section {
    key: string;
    title: string;
    exercises: Exercise[];
}

/** Props of {@link ExerciseList}. */
export interface ExerciseListProps {
    exercises: readonly Exercise[];
    /** The sport whose exercises are shown, and choosing another. */
    sport: string;
    onSport: (sport: string) => void;
    onPick: (exercise: Exercise) => void;
    /** What stands at the end of a row, such as an arrow or how often it is in the day. */
    trailing: (exercise: Exercise) => ReactElement | null;
    /** A button after the row with a tap of its own, such as taking the exercise out again. */
    action?: (exercise: Exercise) => ReactElement | null;
}

/**
 * All exercises to look through, one sport at a time: a search field, chips for the sports and, in strength
 * training, for the muscle groups, and the rows under headings: the groups, or the muscles of the one group chosen.
 * A search looks in every sport.
 * @param props - Component props, see {@link ExerciseListProps}
 * @returns The list
 */
const ExerciseList = ({ exercises, sport, onSport, onPick, trailing, action }: ExerciseListProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const words = useTrainingWords();
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<GroupFilter>('all');
    const chips: FilterChip<GroupFilter>[] = [
        { key: 'all', label: t('all') },
        ...MUSCLE_GROUPS.map(group => ({ key: group, label: words.group(group) })),
        { key: 'other', label: words.group('other') },
    ];
    const sports = sportsOf(exercises, language);
    const isStrength = sport === DEFAULT_SPORT;
    const searchesAll = search.trim() !== '' && (filter === 'all' || !isStrength);
    const matching = exercises.filter(exercise => (searchesAll || exercise.sport === sport) && matchesSearch(exercise.name, search));

    // The muscle an exercise trains most, in the group it is filed under.
    const muscleOf = (exercise: Exercise): string | null => {
        const muscle = exercise.group === 'other' ? null : mainMuscleOf(exercise.muscles, exercise.group);
        return muscle ? words.muscle(muscle) : null;
    };
    const sectionOf = (group: MuscleGroup | 'other'): Section =>
        ({ key: group, title: words.group(group), exercises: matching.filter(exercise => exercise.sport === DEFAULT_SPORT && exercise.group === group) });
    const sectionOfSport = (name: string): Section => ({ key: `sport-${name}`, title: words.sport(name), exercises: matching.filter(exercise => exercise.sport === name) });
    const buildSections = (): Section[] => {
        if (searchesAll) return [...[...MUSCLE_GROUPS, 'other' as const].map(sectionOf), ...sports.filter(name => name !== DEFAULT_SPORT).map(sectionOfSport)];
        if (!isStrength) return [sectionOfSport(sport)];
        if (filter === 'all') return [...MUSCLE_GROUPS, 'other' as const].map(sectionOf);
        if (filter === 'other') return [sectionOf('other')];
        const inGroup = sectionOf(filter).exercises;
        return MUSCLES_OF_GROUP[filter].map(muscle => ({
            key: muscle,
            title: words.muscle(muscle),
            exercises: inGroup.filter(exercise => mainMuscleOf(exercise.muscles, filter) === muscle),
        }));
    };
    const sections = buildSections().filter(section => section.exercises.length > 0);

    const renderRow = (exercise: Exercise, index: number, heading: string): ReactElement => {
        const muscle = muscleOf(exercise);
        return (
            <View key={exercise.id} style={[styles.line, index > 0 && styles.divider]}>
                <TouchableOpacity style={styles.row} onPress={() => onPick(exercise)} accessibilityRole="button" testID={`exercise-${exercise.id}`}>
                    <View style={styles.text}>
                        <Text style={styles.name}>{exercise.name}</Text>
                        {muscle && muscle !== heading ? <Text style={styles.muscle}>{muscle}</Text> : null}
                    </View>
                    {trailing(exercise)}
                </TouchableOpacity>
                {action?.(exercise)}
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <SearchField value={search} onChangeText={setSearch} testID="exercise-search" />
            <View style={styles.chips}>
                <FilterChips chips={sports.map(name => ({ key: name, label: words.sport(name) }))} selected={sport} onSelect={onSport} testIDPrefix="exercise-list-sport" />
            </View>
            {isStrength ? <View style={styles.chips}><FilterChips chips={chips} selected={filter} onSelect={setFilter} testIDPrefix="exercise-filter" /></View> : null}
            <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
                {sections.map(section => (
                    <View key={section.key} style={styles.section} testID={`exercise-section-${section.key}`}>
                        <Text style={styles.heading} accessibilityRole="header">{section.title}</Text>
                        {section.exercises.map((exercise, index) => renderRow(exercise, index, section.title))}
                    </View>
                ))}
                {sections.length === 0 ? <Text style={styles.empty}>{t('noMatch')}</Text> : null}
            </ScrollView>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { flex: 1 },
    chips: { paddingHorizontal: PAGE_PADDING, paddingVertical: 6 },
    list: { paddingHorizontal: PAGE_PADDING, paddingBottom: 32 },
    section: { paddingTop: 12, paddingBottom: 8 },
    heading: { ...TEXT.section, color: colors.text, paddingBottom: 4 },
    line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: MIN_TOUCH_TARGET, paddingVertical: 12 },
    divider: { borderTopWidth: 1, borderTopColor: colors.line },
    text: { flex: 1, gap: 2 },
    name: { ...TEXT.listItem, color: colors.text },
    muscle: { ...TEXT.label, color: colors.textSecondary },
    empty: { ...TEXT.secondary, color: colors.textSecondary, textAlign: 'center', padding: 32 },
});

export default ExerciseList;
