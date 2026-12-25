/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { REST_EXTENSION_SECONDS, TOP_FADE_HEIGHT } from '@core/constants';
import { playChoice, tickSound } from '@core/sound';
import { countDoneSets, lastSetsOf, progressOf, restEndsAt, withRoundsToggled, withSetAdded, withSetChanged, withSetRemoved, withSetToggled } from '@core/training';
import type { LoggedExercise, Workout } from '@core/training';
import { confirmAlert, messageAlert } from '@core/utils/confirmAlert';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import type { RootScreenProps } from '@navigation/types';
import BackButton from '@shared/BackButton';
import BottomBarSpace from '@shared/BottomBarSpace';
import BottomSheet from '@shared/BottomSheet';
import Button from '@shared/Button';
import IconButton from '@shared/IconButton';
import ProgressBar from '@shared/ProgressBar';
import ScreenHeader from '@shared/ScreenHeader';
import SheetHeader from '@shared/SheetHeader';
import TopFade from '@shared/TopFade';
import { TrashIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING } from '@theme/surfaces';
import ExerciseProgress from '../ExerciseProgress';
import RestBar from '../RestBar';
import WorkoutExerciseCard from '../WorkoutExerciseCard';
import { useWorkout } from './useWorkout';
import strings from './WorkoutScreen.i18n';

/**
 * The workout under way (ADR 0054): the day's exercises with their sets to fill in and tick off, the rest
 * after each set, and the end of the workout. It is stored with every change, so it can be left and opened again.
 * @param props - Screen props from the navigator
 * @returns The page
 */
const WorkoutScreen = ({ navigation }: RootScreenProps<'Workout'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { workout, history, change, finish, discard } = useWorkout(
        () => navigation.goBack(),
        () => messageAlert(t('common:error'), t('errorSave'), 'warning'),
    );
    // The rest the user extended or ended, told by when it would have been over; the next set brings a new one.
    const [changedRest, setChangedRest] = useState<{ end: number; extra: number; closed: boolean } | null>(null);
    // It stays while the sheet slides away, so its content does not vanish mid-slide.
    const [shown, setShown] = useState<LoggedExercise | null>(null);
    const [progressOpen, setProgressOpen] = useState(false);

    const { done, total } = workout ? countDoneSets(workout) : { done: 0, total: 0 };
    const restEnd = workout ? restEndsAt(workout) : null;
    const rest = changedRest !== null && changedRest.end === restEnd ? changedRest : { end: restEnd ?? 0, extra: 0, closed: false };

    const leaveAfter = async (ending: Promise<boolean>): Promise<void> => {
        if (await ending) navigation.goBack();
    };
    const askToDiscard = (): void =>
        confirmAlert(t('discardTitle'), t('discardMessage'), () => { void leaveAfter(discard()); }, undefined, { icon: 'trash' });
    const end = (): void => {
        if (done === 0) askToDiscard();
        else if (done === total) void leaveAfter(finish());
        else confirmAlert(t('endTitle'), t('endMessage', { count: total - done }), () => { void leaveAfter(finish()); }, undefined, { icon: 'check', danger: false });
    };

    const renderExercise = (exercise: LoggedExercise): ReactElement | null => {
        if (!workout) return null;
        const tick = (next: Workout): void => {
            playChoice(tickSound(done, countDoneSets(next).done, total));
            change(next);
        };
        return (
            <WorkoutExerciseCard
                key={exercise.id}
                exercise={exercise}
                lastSets={lastSetsOf(history, exercise.exerciseId)}
                onChangeSet={(index, changes) => change(withSetChanged(workout, exercise.id, index, changes))}
                onToggleSet={index => tick(withSetToggled(workout, exercise.id, index, new Date()))}
                onToggleAll={() => tick(withRoundsToggled(workout, exercise.id, new Date()))}
                onAddSet={() => change(withSetAdded(workout, exercise.id))}
                onRemoveSet={() => change(withSetRemoved(workout, exercise.id))}
                onShowProgress={() => {
                    setShown(exercise);
                    setProgressOpen(true);
                }}
            />
        );
    };

    return (
        <SafeAreaView edges={TAB_SCREEN_EDGES} testID="screen-workout" style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
            <View style={styles.header}>
                <ScreenHeader
                    title={workout?.dayName ?? ''}
                    subtitle={workout ? t('progress', { done, total }) : undefined}
                    leading={<BackButton onPress={() => navigation.goBack()} testID="workout-back" />}
                >
                    <IconButton onPress={askToDiscard} accessibilityLabel={t('discard')} testID="workout-discard">
                        <TrashIcon color={colors.errorText} size={18} />
                    </IconButton>
                </ScreenHeader>
                <ProgressBar size="thick" progress={total > 0 ? done / total : 0} testID="workout-progress" />
            </View>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                {workout?.exercises.map(renderExercise)}
                {workout ? (
                    <>
                        {workout.exercises.some(exercise => !exercise.measure) ? <Text style={styles.note}>{t('bodyweight')}</Text> : null}
                        <Button title={t('end')} onPress={end} testID="workout-end" />
                    </>
                ) : null}
            </ScrollView>
            {restEnd !== null && !rest.closed ? (
                <RestBar
                    endsAt={rest.end + rest.extra * 1000}
                    onExtend={() => setChangedRest({ ...rest, extra: rest.extra + REST_EXTENSION_SECONDS })}
                    onClose={() => setChangedRest({ ...rest, closed: true })}
                />
            ) : null}
            <BottomBarSpace fade={restEnd === null || rest.closed} />

            <BottomSheet visible={progressOpen} onClose={() => setProgressOpen(false)} testID="workout-progress-sheet">
                <SheetHeader title={shown?.name ?? ''} onClose={() => setProgressOpen(false)} closeTestID="workout-progress-close" />
                <ScrollView contentContainerStyle={styles.sheet}>
                    {shown && workout ? <ExerciseProgress key={shown.id} points={progressOf([...history, workout], shown.exerciseId)} /> : null}
                </ScrollView>
            </BottomSheet>
            <TopFade />
        </SafeAreaView>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: { flex: 1, paddingTop: TOP_FADE_HEIGHT, backgroundColor: colors.background },
    header: { paddingHorizontal: PAGE_PADDING, paddingTop: 16, paddingBottom: 14, gap: 14 },
    scroll: { flex: 1 },
    content: { paddingHorizontal: PAGE_PADDING, paddingBottom: 40, gap: 14 },
    note: { ...TEXT.label, color: colors.textMuted, textAlign: 'center' },
    sheet: { paddingHorizontal: PAGE_PADDING, paddingBottom: 12 },
});

export default WorkoutScreen;
