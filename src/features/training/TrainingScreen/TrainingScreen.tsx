import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FLOATING_BUTTON_CLEARANCE, TOP_FADE_HEIGHT } from '@core/constants';
import { playSound } from '@core/sound';
import { createSplit, createTrainingId, pastWorkouts, weeklySets } from '@core/training';
import type { TrainingDay, TrainingSplit } from '@core/training';
import { confirmAlert, messageAlert } from '@core/utils/confirmAlert';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import type { RootScreenProps } from '@navigation/types';
import Button from '@shared/Button';
import EmptyState from '@shared/EmptyState';
import PageSheet from '@shared/PageSheet';
import SheetHeader from '@shared/SheetHeader';
import { ChevronDownIcon } from '@shared/icons';
import ScreenHeader from '@shared/ScreenHeader';
import SectionHeader from '@shared/SectionHeader';
import TopFade from '@shared/TopFade';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import { CARD_GAP, LIST_ITEM_GAP, MIN_TOUCH_TARGET, PAGE_PADDING } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import DayEditor from '../DayEditor';
import ExerciseLibrarySheet from '../ExerciseLibrarySheet';
import PastWorkoutCard from '../PastWorkoutCard';
import ScheduleSection from '../ScheduleSection';
import SplitSheet from '../SplitSheet';
import TrainingDayCard from '../TrainingDayCard';
import TrainingOverview from '../TrainingOverview';
import WeeklySetsCard from '../WeeklySetsCard';
import WorkoutLogSheet from '../WorkoutLogSheet';
import { useTraining } from '../useTraining';
import strings from './TrainingScreen.i18n';

// How many past workouts the page itself shows; the others are in the sheet.
const RECENT_WORKOUTS = 3;

/**
 * The Training tab (ADR 0049): the tree with today's trainings, this week, the sets each muscle gets in it,
 * the plan's days and the last workouts, and the way to the other plans and to the exercises. Opened with a day (from Start), it shows that day.
 * @param props - Screen props from the navigator
 * @returns The screen
 */
const TrainingScreen = ({ navigation, route }: RootScreenProps<'Training'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const training = useTraining();
    const { active } = training;
    const [splitsOpen, setSplitsOpen] = useState(false);
    const [libraryOpen, setLibraryOpen] = useState(false);
    const [setsOpen, setSetsOpen] = useState(false);
    const [logOpen, setLogOpen] = useState(false);
    const [openWorkoutId, setOpenWorkoutId] = useState<string | null>(null);
    const past = pastWorkouts(training.workouts);
    // The day in the form. It stays while the sheet slides away, so its content does not vanish mid-slide.
    const [editedDay, setEditedDay] = useState<TrainingDay | null>(null);
    const [dayOpen, setDayOpen] = useState(false);

    // The day Start asks for opens once it is loaded; then the request is cleared, so that the same day
    // can be asked for again.
    const requestedId = route.params?.dayId;
    const requestedDay = active?.days.find(day => day.id === requestedId);
    const [answeredId, setAnsweredId] = useState<string | undefined>();
    if (answeredId !== requestedId && (requestedDay || !requestedId)) {
        setAnsweredId(requestedId);
        if (requestedDay) {
            setEditedDay(requestedDay);
            setDayOpen(true);
        }
    }
    useEffect(() => {
        if (answeredId) navigation.setParams({ dayId: undefined });
    }, [answeredId, navigation]);

    // Tells about a change that could not be saved.
    const orWarn = async (change: Promise<boolean>): Promise<boolean> => {
        const saved = await change;
        if (!saved) messageAlert(t('common:error'), t('errorSave'), 'warning');
        return saved;
    };

    const addSplit = async (): Promise<TrainingSplit | null> => {
        const split = createSplit(t('newPlanName'), null, day => day);
        return (await orWarn(training.addSplit(split))) ? split : null;
    };

    const openDay = (day: TrainingDay): void => {
        setEditedDay(day);
        setDayOpen(true);
    };
    // A new day is stored right away, under a name it can keep; its form then saves itself.
    const addDay = async (): Promise<void> => {
        const day: TrainingDay = { id: createTrainingId(), name: t('dayName', { number: (active?.days.length ?? 0) + 1 }), exercises: [] };
        if (await orWarn(training.saveDay(day))) openDay(day);
    };
    const startDay = async (day: TrainingDay): Promise<void> => {
        const goesOn = training.openWorkout?.dayId === day.id;
        if (!goesOn && !(await orWarn(training.startDay(day)))) return;
        setDayOpen(false);
        navigation.navigate('Workout');
    };
    const logDay = async (day: TrainingDay): Promise<void> => {
        if (!(await orWarn(training.logDay(day)))) return;
        playSound('done');
        setDayOpen(false);
    };
    const openLog = (workoutId: string | null): void => {
        setOpenWorkoutId(workoutId);
        setLogOpen(true);
    };
    const askToDeleteDay = (day: TrainingDay): void =>
        confirmAlert(t('deleteDayTitle'), t('deleteDayMessage', { name: day.name }), () => {
            setDayOpen(false);
            void orWarn(training.removeDay(day.id));
        }, undefined, { icon: 'trash' });

    return (
        <SafeAreaView testID="screen-training" edges={TAB_SCREEN_EDGES} style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} testID="training-list">
                <ScreenHeader
                    title={t('title')}
                    below={active ? (
                        <Pressable style={styles.plan} onPress={() => setSplitsOpen(true)} accessibilityRole="button" accessibilityLabel={t('plan', { name: active.name })} testID="training-plans">
                            <Text style={[styles.planName, { color: colors.primaryText }]} numberOfLines={1}>{active.name}</Text>
                            <ChevronDownIcon color={colors.primaryText} size={16} strokeWidth={3} />
                        </Pressable>
                    ) : null}
                >
                    <Button compact variant="secondary" title={t('exercises')} onPress={() => setLibraryOpen(true)} style={styles.exercises} testID="training-exercises" />
                </ScreenHeader>

                {training.loaded && !active ? (
                    <EmptyState
                        scene="sleeping"
                        title={t('emptyTitle')}
                        message={t('empty')}
                        actionLabel={t('newPlan')}
                        onAction={() => { void addSplit(); }}
                        actionTestID="training-new-plan"
                    />
                ) : null}

                {active && active.days.length > 0 ? (
                    <TrainingOverview
                        training={training}
                        split={active}
                        orWarn={orWarn}
                        onStart={day => { void startDay(day); }}
                        onContinue={() => navigation.navigate('Workout')}
                        onOpenDay={openDay}
                        onOpenCalendar={() => openLog(null)}
                        onOpenSets={() => setSetsOpen(true)}
                    />
                ) : null}

                {active ? (
                    <View style={styles.section}>
                        <SectionHeader title={t('days')} />
                        {active.days.length > 0 ? (
                            <ScheduleSection
                                split={active}
                                onChange={rhythm => { void orWarn(training.setRhythm(rhythm)); }}
                                onToday={step => { void orWarn(training.setRhythmToday(step)); }}
                            />
                        ) : null}
                        <View style={styles.days}>
                            {active.days.map((day, index) => (
                                <TrainingDayCard key={day.id} day={day} number={index + 1} inRhythm={active.rhythm === true} exerciseById={training.exerciseById} onPress={() => openDay(day)} />
                            ))}
                        </View>
                        <Button variant="secondary" title={t('addDay')} onPress={() => { void addDay(); }} testID="training-add-day" />
                    </View>
                ) : null}

                {past.length > 0 ? (
                    <View style={styles.section}>
                        <SectionHeader title={t('recent')} actionLabel={t('allWorkouts')} onAction={() => openLog(null)} actionTestID="training-all-workouts" />
                        <View style={styles.days}>
                            {past.slice(0, RECENT_WORKOUTS).map((workout, index) => (
                                <PastWorkoutCard key={workout.id} workout={workout} onPress={() => openLog(workout.id)} testID={`training-recent-${index + 1}`} />
                            ))}
                        </View>
                    </View>
                ) : null}
            </ScrollView>

            <SplitSheet
                visible={splitsOpen}
                splits={training.splits}
                activeId={active?.id ?? null}
                onChoose={id => {
                    setSplitsOpen(false);
                    void orWarn(training.chooseSplit(id));
                }}
                onAdd={addSplit}
                onRename={(split, name) => { void orWarn(training.renameSplit(split, name)); }}
                onDelete={id => { void orWarn(training.removeSplit(id)); }}
                onClose={() => setSplitsOpen(false)}
            />
            <PageSheet visible={dayOpen} onClose={() => setDayOpen(false)}>
                {editedDay ? (
                    <DayEditor
                        key={editedDay.id}
                        day={editedDay}
                        catalogue={training.catalogue}
                        exerciseById={training.exerciseById}
                        onSave={day => orWarn(training.saveDay(day))}
                        onSaveExercise={exercise => orWarn(training.storeExercise(exercise))}
                        onDelete={() => askToDeleteDay(editedDay)}
                        onStart={day => { void startDay(day); }}
                        onLog={day => { void logDay(day); }}
                        takenWeekdays={(active?.days ?? []).filter(day => day.id !== editedDay.id).flatMap(day => day.weekdays ?? [])}
                        rhythm={active?.rhythm ? {
                            place: active.days.findIndex(day => day.id === editedDay.id) + 1,
                            count: active.days.length,
                            onMove: by => { void orWarn(training.moveDay(editedDay.id, by)); },
                        } : null}
                        underWay={training.openWorkout?.dayId === editedDay.id}
                        onClose={() => setDayOpen(false)}
                    />
                ) : null}
            </PageSheet>
            <PageSheet visible={setsOpen} onClose={() => setSetsOpen(false)}>
                <SheetHeader title={t('weeklySets')} onClose={() => setSetsOpen(false)} closeTestID="weekly-sets-close" />
                {active ? (
                    <ScrollView contentContainerStyle={styles.sets}>
                        <WeeklySetsCard
                            parts={weeklySets(active, id => training.exerciseById.get(id)?.muscles ?? {})}
                            level={training.level}
                            focuses={training.focuses}
                            onFocus={(part, focus) => { void orWarn(training.setFocus(part, focus)); }}
                            onOpenProfile={() => {
                                setSetsOpen(false);
                                navigation.navigate('ProfileSetup');
                            }}
                        />
                    </ScrollView>
                ) : null}
            </PageSheet>
            <ExerciseLibrarySheet
                visible={libraryOpen}
                catalogue={training.catalogue}
                workouts={training.workouts}
                onSave={exercise => orWarn(training.storeExercise(exercise))}
                onRemove={exercise => orWarn(exercise.origin === 'own' ? training.removeExercise(exercise.id) : training.resetExercise(exercise.id))}
                onClose={() => setLibraryOpen(false)}
            />
            <WorkoutLogSheet
                visible={logOpen}
                workouts={past}
                openId={openWorkoutId}
                onOpen={setOpenWorkoutId}
                onDelete={id => { void orWarn(training.removeWorkout(id)); }}
                onClose={() => setLogOpen(false)}
            />
            <TopFade />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: { flex: 1, paddingTop: TOP_FADE_HEIGHT },
    content: { paddingHorizontal: PAGE_PADDING, paddingTop: 16, paddingBottom: FLOATING_BUTTON_CLEARANCE, gap: CARD_GAP },
    section: { gap: 12 },
    // Its touch target reaches a little under the title and out of the header, which stays as high as its text.
    plan: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, minHeight: MIN_TOUCH_TARGET, marginTop: -8, marginBottom: -12 },
    planName: { ...TEXT.button, flexShrink: 1 },
    exercises: { minHeight: 48, borderRadius: 24 },
    sets: { paddingHorizontal: PAGE_PADDING, paddingBottom: 40 },
    days: { gap: LIST_ITEM_GAP },
});

export default TrainingScreen;
