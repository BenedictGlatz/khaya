/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { countDoneSets } from '@core/training';
import type { Workout } from '@core/training';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { figureColors } from '../WeeklySetsTile/figureColors';

const HEIGHT = 8;

/** Props of {@link WorkoutProgress}. */
export interface WorkoutProgressProps {
    workout: Workout;
    label: string;
}

/**
 * How far a workout is: a bar with a part for each exercise, as long as it has sets, which fill in any order.
 * @param props - Component props, see {@link WorkoutProgressProps}
 * @returns The bar
 */
const WorkoutProgress = ({ workout, label }: WorkoutProgressProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, figureColors(colors, isDarkMode).muscle.best);
    const { done, total } = countDoneSets(workout);
    return (
        <View style={styles.bar} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: total, now: done }} testID="workout-progress">
            {workout.exercises.filter(({ sets }) => sets.length > 0).map(({ id, sets }) => (
                <View key={id} style={[styles.part, { flex: sets.length }]}>
                    <View style={[styles.fill, { width: `${(sets.filter(({ at }) => at !== null).length / sets.length) * 100}%` }]} />
                </View>
            ))}
        </View>
    );
};

const createStyles = (colors: ThemeColors, fill: string) => StyleSheet.create({
    bar: { flexDirection: 'row', gap: 4 },
    part: { height: HEIGHT, borderRadius: HEIGHT / 2, backgroundColor: colors.track, overflow: 'hidden' },
    fill: { height: HEIGHT, borderRadius: HEIGHT / 2, backgroundColor: fill },
});

export default WorkoutProgress;
