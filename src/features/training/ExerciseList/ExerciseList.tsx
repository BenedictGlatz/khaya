/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MUSCLE_GROUPS } from '@core/training';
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

/** Props of {@link ExerciseList}. */
export interface ExerciseListProps {
    exercises: readonly Exercise[];
    onPick: (exercise: Exercise) => void;
    /** What stands at the end of a row, such as an arrow or how often it is in the day. */
    trailing: (exercise: Exercise) => ReactElement | null;
}

/**
 * All exercises to look through: a search field, chips for the muscle groups, and the rows.
 * @param props - Component props, see {@link ExerciseListProps}
 * @returns The list
 */
const ExerciseList = ({ exercises, onPick, trailing }: ExerciseListProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<GroupFilter>('all');
    const chips: FilterChip<GroupFilter>[] = [
        { key: 'all', label: t('all') },
        ...MUSCLE_GROUPS.map(group => ({ key: group, label: words.group(group) })),
        { key: 'other', label: words.group('other') },
    ];
    const shown = exercises.filter(exercise => (filter === 'all' || exercise.group === filter) && matchesSearch(exercise.name, search));

    return (
        <View style={styles.container}>
            <SearchField value={search} onChangeText={setSearch} testID="exercise-search" />
            <View style={styles.chips}><FilterChips chips={chips} selected={filter} onSelect={setFilter} testIDPrefix="exercise-filter" /></View>
            <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
                {shown.map((exercise, index) => (
                    <TouchableOpacity
                        key={exercise.id}
                        style={[styles.row, index > 0 && styles.divider]}
                        onPress={() => onPick(exercise)}
                        accessibilityRole="button"
                        testID={`exercise-${exercise.id}`}
                    >
                        <View style={styles.text}>
                            <Text style={styles.name}>{exercise.name}</Text>
                            <Text style={styles.group}>{words.group(exercise.group)}</Text>
                        </View>
                        {trailing(exercise)}
                    </TouchableOpacity>
                ))}
                {shown.length === 0 ? <Text style={styles.empty}>{t('noMatch')}</Text> : null}
            </ScrollView>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { flex: 1 },
    chips: { paddingHorizontal: PAGE_PADDING, paddingVertical: 12 },
    list: { paddingHorizontal: PAGE_PADDING, paddingBottom: 32 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: MIN_TOUCH_TARGET, paddingVertical: 12 },
    divider: { borderTopWidth: 1, borderTopColor: colors.line },
    text: { flex: 1, gap: 2 },
    name: { ...TEXT.listItem, color: colors.text },
    group: { ...TEXT.label, color: colors.textSecondary },
    empty: { ...TEXT.secondary, color: colors.textSecondary, textAlign: 'center', padding: 32 },
});

export default ExerciseList;
