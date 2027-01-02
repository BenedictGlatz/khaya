/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { ASSISTANT_ROOM } from '@features/assistant/assistantRoom';
import type { GestureResponderEvent, LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { countDoneSets, lastSetsOf, nextOpenSet, progressOf, withEffort, withRoundsToggled, withSetAdded, withSetChanged, withSetRemoved, withSetToggled, withSetsConfirmed } from '@core/training';
import type { LoggedExercise } from '@core/training';
import { confirmAlert, messageAlert } from '@core/utils/confirmAlert';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import type { RootScreenProps } from '@navigation/types';
import BackButton from '@shared/BackButton';
import BottomBarSpace from '@shared/BottomBarSpace';
import BottomSheet from '@shared/BottomSheet';
import Button from '@shared/Button';
import IconButton from '@shared/IconButton';
import ScreenHeader from '@shared/ScreenHeader';
import SheetHeader from '@shared/SheetHeader';
import TopFade from '@shared/TopFade';
import { CheckIcon, TrashIcon } from '@shared/icons';
import { useReducedMotion } from '@shared/useReducedMotion';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_GAP, PAGE_PADDING } from '@theme/surfaces';
import ExerciseProgress from '../ExerciseProgress';
import HoldTimerSheet from '../HoldTimerSheet';
import type { TimerStart } from '../HoldTimerSheet';
import PopupMenu, { useMenuAnchor } from '../PopupMenu';
import RestTimer from '../RestTimer';
import StretchCard from '../StretchCard';
import { MoreIcon } from '../TrainingIcons';
import { celebrateWorkout } from '../WorkoutDone';
import type { WindowPoint } from '../WorkoutDone';
import WorkoutExerciseCard from '../WorkoutExerciseCard';
import WorkoutExerciseRow from '../WorkoutExerciseRow';
import WorkoutProgress from '../WorkoutProgress';
import { scrollToShow } from './scrollToShow';
import { minutesSince } from './minutesSince';
import { useUpNext } from './useUpNext';
import { useWorkout } from './useWorkout';
import { useWorkoutFlow } from './useWorkoutFlow';
import strings from './WorkoutScreen.i18n';

const MENU_WIDTH = 252;
// Above the open exercise the one before stays in sight a little; below it the page fades out and the small rest floats.
const CARD_MARGINS = { top: 12, bottom: 84 } as const;

/**
 * The workout under way (ADR 0054, ADR 0069): all exercises of the day as a list, one of them open to fill in and tick off its sets, in any
 * order. The rest after each set, the next exercise and the end come by themselves. It is stored with every change, so it can be left and opened again.
 * @param props - Screen props from the navigator
 * @returns The page
 */
const WorkoutScreen = ({ navigation }: RootScreenProps<'Workout'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const isReduced = useReducedMotion();
    const { workout, history, exerciseById, restStartsSmall, change, finish, discard } = useWorkout(
        () => navigation.goBack(),
        () => messageAlert(t('common:error'), t('errorSave'), 'warning'),
    );
    // It stays while the sheet slides away, so its content does not vanish mid-slide.
    const [shown, setShown] = useState<LoggedExercise | null>(null);
    const [progressOpen, setProgressOpen] = useState(false);
    const [timerStart, setTimerStart] = useState<TimerStart | null>(null);
    const [isTimerOpen, setIsTimerOpen] = useState(false);
    const menu = useMenuAnchor();
    const scroll = useRef<ScrollView>(null);
    const seen = useRef({ y: 0, height: 0 });
    // The exercise that was brought into sight last: one that opens is, one that is changed stays where it is.
    const broughtId = useRef<string | null>(null);
    const bringIntoSight = (id: string) => ({ nativeEvent }: LayoutChangeEvent): void => {
        if (broughtId.current === id || seen.current.height === 0) return;
        broughtId.current = id;
        const y = scrollToShow(nativeEvent.layout, seen.current, CARD_MARGINS);
        if (y !== null) scroll.current?.scrollTo({ y, animated: !isReduced });
    };

    // To the tree, wherever the workout was opened from: there its branch grows.
    const finishAndLeave = async (): Promise<boolean> => {
        const isFinished = await finish();
        if (isFinished) navigation.popTo('Tabs', { screen: 'Training' });
        return isFinished;
    };
    const discardAndLeave = async (): Promise<void> => {
        if (await discard()) navigation.goBack();
    };
    // Where the page was touched last: "Done!" comes out of the last tick.
    const touched = useRef<WindowPoint | null>(null);
    const noteTouch = ({ nativeEvent }: GestureResponderEvent): boolean => {
        touched.current = { x: nativeEvent.pageX, y: nativeEvent.pageY };
        // It only looks on: the touch goes to what lies under it.
        return false;
    };
    const celebrate = (): void => {
        if (!workout) return;
        const hasSets = workout.exercises.some(({ measure = 'sets' }) => measure !== 'minutes');
        celebrateWorkout({
            id: workout.id,
            sets: hasSets ? countDoneSets(workout).done : null,
            minutes: minutesSince(workout.startedAt, new Date()),
            from: touched.current,
            onLeave: finishAndLeave,
            onBack: () => flow.stay(),
        });
    };
    const flow = useWorkoutFlow({ workout, change, restStartsSmall, isTimerOpen, onAllDone: celebrate });
    const { openExercise, rest, tick } = flow;
    const upNext = useUpNext(flow.upNext, rest?.afterId);

    const { done, total } = workout ? countDoneSets(workout) : { done: 0, total: 0 };
    const nextSet = workout ? nextOpenSet(workout) : null;
    const isStretch = ({ exerciseId }: LoggedExercise): boolean => exerciseById.get(exerciseId)?.sport === 'stretching';
    const isStretching = workout !== null && workout.exercises.length > 0 && workout.exercises.every(isStretch);

    const askToDiscard = (): void =>
        confirmAlert(t('discardTitle'), t('discardMessage'), () => { void discardAndLeave(); }, undefined, { icon: 'trash' });
    const end = (): void => {
        if (done === 0) askToDiscard();
        else if (done === total) celebrate();
        else confirmAlert(t('endTitle'), t('endMessage', { count: total - done }), () => { void finishAndLeave(); }, undefined, { icon: 'check', danger: false });
    };

    const renderExercise = (exercise: LoggedExercise): ReactElement | null => {
        if (!workout) return null;
        const kind = exerciseById.get(exercise.exerciseId);
        const startTimer = (): void => {
            setTimerStart({ exerciseId: exercise.id, set: exercise.sets.findIndex(({ at }) => at === null), key: (timerStart?.key ?? 0) + 1 });
            setIsTimerOpen(true);
        };
        const toggle = (index: number): void => tick(withSetToggled(workout, exercise.id, index, new Date()));
        if (isStretch(exercise)) {
            return <StretchCard key={exercise.id} exercise={exercise} nextSet={nextSet?.exerciseId === exercise.id ? nextSet.set : null} onToggleSet={toggle} onStartTimer={startTimer} />;
        }
        if (exercise.id !== openExercise?.id) return <WorkoutExerciseRow key={exercise.id} exercise={exercise} kind={kind} onOpen={() => flow.open(exercise.id)} />;
        return (
            <View key={exercise.id} onLayout={bringIntoSight(exercise.id)}>
                <WorkoutExerciseCard
                    exercise={exercise}
                    kind={kind}
                    lastSets={lastSetsOf(history, exercise.exerciseId)}
                    onClose={flow.close}
                    onChangeSet={(index, changes) => change(withSetChanged(workout, exercise.id, index, changes))}
                    onToggleSet={toggle}
                    onEffort={effort => change(withEffort(workout, exercise.id, effort))}
                    onStartTimer={startTimer}
                    onFinishAll={() => tick(withRoundsToggled(workout, exercise.id, new Date()))}
                    // It stays open for the set that was added, or while one is left out.
                    onAddSet={() => { flow.open(exercise.id); tick(withSetAdded(workout, exercise.id)); }}
                    onRemoveSet={() => { flow.open(exercise.id); tick(withSetRemoved(workout, exercise.id)); }}
                    onShowProgress={() => {
                        setShown(exercise);
                        setProgressOpen(true);
                    }}
                    pulse={flow.pulse}
                    isResting={rest !== null}
                />
            </View>
        );
    };

    const progressText = t(isStretching ? 'progressStretching' : 'progress', { done, total });
    const menuEntry = (key: 'end' | 'discard', mark: ReactElement, onPress: () => void) =>
        ({ key, label: t(key), mark, testID: `workout-menu-${key}`, onPress: () => { menu.close(); onPress(); } });
    return (
        <SafeAreaView edges={TAB_SCREEN_EDGES} testID="screen-workout" style={styles.container} onStartShouldSetResponderCapture={noteTouch}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
            <View style={styles.header}>
                <ScreenHeader title={workout?.dayName ?? ''} subtitle={workout ? progressText : undefined} leading={<BackButton onPress={() => navigation.goBack()} testID="workout-back" />}>
                    <View ref={menu.ref} collapsable={false}>
                        <IconButton onPress={() => menu.open()} accessibilityLabel={t('more')} testID="workout-more"><MoreIcon color={colors.textSecondary} /></IconButton>
                    </View>
                </ScreenHeader>
                {workout ? <WorkoutProgress workout={workout} label={progressText} /> : null}
            </View>
            <ScrollView
                ref={scroll}
                style={styles.scroll}
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                onLayout={({ nativeEvent }) => { seen.current.height = nativeEvent.layout.height; }}
                onScroll={({ nativeEvent }) => { seen.current.y = nativeEvent.contentOffset.y; }}
                scrollEventThrottle={16}
            >
                {workout?.exercises.map(renderExercise)}
                {workout ? <Button variant="secondary" title={t('end')} onPress={end} style={styles.end} testID="workout-end" /> : null}
            </ScrollView>
            <BottomBarSpace />
            {rest ? (
                <RestTimer
                    key={rest.key}
                    endsAt={rest.endsAt}
                    seconds={rest.seconds}
                    startsBig={rest.startsBig}
                    title={upNext.title}
                    detail={upNext.detail}
                    canChoose={upNext.isOther}
                    isReduced={isReduced}
                    onExtend={flow.extendRest}
                    onGone={flow.endRest}
                />
            ) : null}

            <PopupMenu
                anchor={menu.anchor}
                width={MENU_WIDTH}
                entries={[
                    menuEntry('end', <CheckIcon color={colors.text} size={21} strokeWidth={2.4} />, end),
                    { ...menuEntry('discard', <TrashIcon color={colors.errorText} size={20} />, askToDiscard), tone: 'danger', hasDivider: true },
                ]}
                onClose={menu.close}
                testID="workout-menu"
            />
            {workout ? (
                <HoldTimerSheet
                    visible={isTimerOpen}
                    workout={workout}
                    start={timerStart}
                    onFinished={sets => tick(withSetsConfirmed(workout, sets, new Date()))}
                    onClose={() => setIsTimerOpen(false)}
                />
            ) : null}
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
    header: { paddingHorizontal: PAGE_PADDING, paddingTop: 16, paddingBottom: 16, gap: 16 },
    scroll: { flex: 1 },
    content: { paddingHorizontal: PAGE_PADDING, paddingBottom: 40 + ASSISTANT_ROOM, gap: LIST_ITEM_GAP },
    end: { marginTop: 6 },
    sheet: { paddingHorizontal: PAGE_PADDING, paddingBottom: 12 },
});

export default WorkoutScreen;
