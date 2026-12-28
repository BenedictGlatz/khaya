/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Workout } from '@core/training';
import { confirmAlert } from '@core/utils/confirmAlert';
import { formatDayMonthYear, fromLocalISODate } from '@core/utils/dates';
import BackButton from '@shared/BackButton';
import Button from '@shared/Button';
import Card from '@shared/Card';
import PageSheet from '@shared/PageSheet';
import ScreenHeader from '@shared/ScreenHeader';
import { TrashIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { PAGE_PADDING } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import { useTrainingWords } from '../useTrainingWords';
import strings from './WorkoutLogSheet.i18n';

/** Props of {@link WorkoutLogSheet}. */
export interface WorkoutLogSheetProps {
    visible: boolean;
    /** The workout looked back at. */
    workout: Workout | null;
    onDelete: (id: string) => void;
    onClose: () => void;
}

/**
 * A workout that is over, with the sets of its exercises, where it can also be deleted.
 * @param props - Component props, see {@link WorkoutLogSheetProps}
 * @returns The sheet
 */
const WorkoutLogSheet = ({ visible, workout, onDelete, onClose }: WorkoutLogSheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();

    const askToDelete = ({ id, dayName, date }: Workout): void => confirmAlert(
        t('deleteTitle'), t('deleteMessage', { name: dayName, date: formatDayMonthYear(fromLocalISODate(date)) }), () => onDelete(id), undefined, { icon: 'trash' },
    );
    return (
        <PageSheet visible={visible} onClose={onClose}>
            {workout ? (
                <View style={styles.container} testID="workout-log">
                    <View style={styles.header}>
                        <ScreenHeader
                            title={workout.dayName}
                            subtitle={`${formatDayMonthYear(fromLocalISODate(workout.date))} · ${words.done(workout)}`}
                            leading={<BackButton onPress={onClose} testID="workout-log-close" />}
                        />
                    </View>
                    <ScrollView contentContainerStyle={styles.content}>
                        {workout.exercises.length > 0 ? (
                            <Card style={styles.exercises} testID="workout-log-sets">
                                {workout.exercises.map(exercise => (
                                    <View key={exercise.id}>
                                        <Text style={styles.exercise}>{exercise.name}</Text>
                                        <Text style={styles.sets}>{words.loggedSets(exercise.sets.filter(set => set.at !== null), exercise.measure)}{exercise.effort ? ` · ${words.effort(exercise.effort)}` : ''}</Text>
                                    </View>
                                ))}
                            </Card>
                        ) : null}
                        <Button variant="secondary" title={t('delete')} icon={<TrashIcon color={colors.errorText} size={18} />} onPress={() => askToDelete(workout)} testID="workout-log-delete" />
                    </ScrollView>
                </View>
            ) : null}
        </PageSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { paddingHorizontal: PAGE_PADDING, paddingTop: 16, paddingBottom: 12 },
    content: { paddingHorizontal: PAGE_PADDING, paddingBottom: 40, gap: 16 },
    exercises: { gap: 12 },
    exercise: { ...TEXT.link, color: colors.text },
    sets: { ...TEXT.secondary, color: colors.textSecondary },
});

export default WorkoutLogSheet;
