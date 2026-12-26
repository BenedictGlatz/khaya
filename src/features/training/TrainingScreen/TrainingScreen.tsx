import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FLOATING_BUTTON_CLEARANCE, TOP_FADE_HEIGHT } from '@core/constants';
import { createSplit, createTrainingId, weeklySets, withDay } from '@core/training';
import type { TrainingDay } from '@core/training';
import { messageAlert } from '@core/utils/confirmAlert';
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
import { CARD_GAP, MIN_TOUCH_TARGET, PAGE_PADDING } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import ExerciseLibrarySheet from '../ExerciseLibrarySheet';
import PlanSheet from '../PlanSheet';
import type { PlanPlace } from '../PlanSheet';
import TrainingOverview from '../TrainingOverview';
import WeeklySetsCard from '../WeeklySetsCard';
import { useTraining } from '../useTraining';
import strings from './TrainingScreen.i18n';

/**
 * The Training tab (ADR 0049): the tree with today's trainings, this week, the sets each muscle gets in it,
 * and the way to the plan's sheet and to the exercises. Opened with a day (from Start), it shows that day.
 * @param props - Screen props from the navigator
 * @returns The screen
 */
const TrainingScreen = ({ navigation, route }: RootScreenProps<'Training'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const training = useTraining();
    const { active } = training;
    const [libraryOpen, setLibraryOpen] = useState(false);
    const [setsOpen, setSetsOpen] = useState(false);
    // Where the plan's sheet is. It stays while the sheet slides away, so its content does not vanish mid-slide.
    const [planPlace, setPlanPlace] = useState<PlanPlace>({ step: 'plan' });
    const [planOpen, setPlanOpen] = useState(false);
    const openPlan = (place: PlanPlace): void => {
        setPlanPlace(place);
        setPlanOpen(true);
    };

    // The day Start asks for opens once it is loaded; then the request is cleared, so that the same day
    // can be asked for again.
    const requestedId = route.params?.dayId;
    const requestedDay = active?.days.find(day => day.id === requestedId);
    const [answeredId, setAnsweredId] = useState<string | undefined>();
    if (answeredId !== requestedId && (requestedDay || !requestedId)) {
        setAnsweredId(requestedId);
        if (requestedDay) openPlan({ step: 'day', dayId: requestedDay.id });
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

    const addSplit = (): Promise<boolean> => orWarn(training.addSplit(createSplit(t('newPlanName'), null, day => day)));
    // The first training of a plan is stored right away, under a name it can keep.
    const addDay = async (): Promise<void> => {
        const day: TrainingDay = { id: createTrainingId(), name: t('dayName', { number: 1 }), exercises: [] };
        if (await orWarn(training.changePlan(split => withDay(split, day)))) openPlan({ step: 'day', dayId: day.id });
    };
    const startDay = async (day: TrainingDay): Promise<void> => {
        const goesOn = training.openWorkout?.dayId === day.id;
        if (!goesOn && !(await orWarn(training.startDay(day)))) return;
        setPlanOpen(false);
        navigation.navigate('Workout');
    };

    return (
        <SafeAreaView testID="screen-training" edges={TAB_SCREEN_EDGES} style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} testID="training-list">
                <ScreenHeader
                    title={t('title')}
                    below={active ? (
                        <Pressable style={styles.plan} onPress={() => openPlan({ step: 'plan' })} accessibilityRole="button" accessibilityLabel={t('plan', { name: active.name })} testID="training-plans">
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
                        onOpenDay={day => openPlan({ step: 'day', dayId: day.id })}
                        onOpenCalendar={() => navigation.navigate('TrainingCalendar')}
                        onOpenSets={() => setSetsOpen(true)}
                    />
                ) : null}

                {active && active.days.length === 0 ? (
                    <View style={styles.section}>
                        <SectionHeader title={t('days')} />
                        <Button variant="secondary" title={t('addDay')} onPress={() => { void addDay(); }} testID="training-add-day" />
                    </View>
                ) : null}
            </ScrollView>

            <PlanSheet
                visible={planOpen}
                place={planPlace}
                onPlace={setPlanPlace}
                training={training}
                orWarn={orWarn}
                onStart={day => { void startDay(day); }}
                onClose={() => setPlanOpen(false)}
            />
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
});

export default TrainingScreen;
