/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatRest, startTimer, toMinutes } from '@core/training';
import type { LoggedExercise, TimerPhase, Workout } from '@core/training';
import Card from '@shared/Card';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import IconButton from '@shared/IconButton';
import { CloseIcon, PlayIcon } from '@shared/icons';
import PageSheet from '@shared/PageSheet';
import ScreenHeader from '@shared/ScreenHeader';
import { useKeepAwake } from '@shared/useKeepAwake';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { PAGE_PADDING, smallSurface } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { NextIcon, PauseIcon, PreviousIcon } from '../TrainingIcons';
import { useTrainingWords } from '../useTrainingWords';
import TimerRing from './TimerRing';
import { useHoldTimer } from './useHoldTimer';
import strings from './HoldTimerSheet.i18n';

const SMALL_BUTTON = 60;
const MAIN_BUTTON = 84;

/** Where a timer begins. */
export interface TimerStart {
    /** The exercise's entry in the workout, and its set. */
    exerciseId: string;
    set: number;
    /** Another with every start, so that a second timer does not go on with the first. */
    key: number;
}

/** Props of {@link HoldTimerSheet}. */
export interface HoldTimerSheetProps {
    visible: boolean;
    workout: Workout;
    /** Where it begins, or null before the first one. It stays while the sheet slides away. */
    start: TimerStart | null;
    /** Called with the sets that ran out, to be confirmed. */
    onFinished: (sets: TimerPhase[]) => void;
    onClose: () => void;
}

type TimerProps = Omit<HoldTimerSheetProps, 'start'> & { exercise: LoggedExercise; from: number };

const Timer = ({ visible, workout, exercise, from, onFinished, onClose }: TimerProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const { view, isPaused, togglePause, skip } = useHoldTimer(() => startTimer(workout, exercise.id, from, Date.now()), visible, onFinished, onClose);
    useKeepAwake(visible && !isPaused);

    const { name, sets, measure } = exercise;
    const hasSides = sets.some(set => set.side !== undefined);
    // Both sides of a set are one.
    const numberOf = (index: number): number => (hasSides ? Math.floor(index / 2) : index) + 1;
    const total = numberOf(sets.length - 1);
    const describe = (phase: TimerPhase): string => {
        if (phase.kind === 'rest') return t('rest');
        if (phase.kind === 'partner') return t('partnerRound', { set: numberOf(phase.set), total });
        const place = t(measure === 'rounds' ? 'round' : 'set', { set: numberOf(phase.set), total });
        const side = sets[phase.set]?.side;
        return side ? `${t(side === 'left' ? 'leftSide' : 'rightSide')} · ${place}` : place;
    };
    const nameNext = (phase: TimerPhase): string => {
        if (phase.kind === 'partner') return t('nextPartner', { set: numberOf(phase.set) });
        const side = sets[phase.set]?.side;
        if (side) return t(side === 'left' ? 'nextLeft' : 'nextRight', { name });
        return t(measure === 'rounds' ? 'nextRound' : 'nextSet', { name, set: numberOf(phase.set) });
    };
    const button = (label: string, onPress: () => void, icon: ReactElement, testID: string, isMain = false): ReactElement => (
        <Pressable style={[styles.button, isMain ? styles.main : null]} onPress={withTapFeedback(onPress)} accessibilityRole="button" accessibilityLabel={label} testID={testID}>
            {icon}
            <HapticTap />
        </Pressable>
    );

    return (
        <View style={styles.page} testID="hold-timer">
            <ScreenHeader
                title={workout.dayName}
                subtitle={t('left', { time: formatRest(view.totalLeft) })}
                leading={<IconButton onPress={onClose} accessibilityLabel={t('end')} testID="timer-close"><CloseIcon color={colors.text} size={20} strokeWidth={2.6} /></IconButton>}
            />
            <View style={styles.sections} aria-hidden>
                {sets.map((set, index) => <View key={index} style={[styles.section, set.at === null ? null : styles.sectionDone]} />)}
            </View>
            <View style={styles.middle}>
                <Text style={styles.name} accessibilityRole="header" numberOfLines={2}>{name}</Text>
                <TimerRing left={1 - view.progress} isQuiet={view.phase?.kind === 'partner'}>
                    <Text style={styles.time} accessibilityRole="timer" testID="timer-time">{formatRest(view.secondsLeft)}</Text>
                    <Text style={styles.place} testID="timer-place">{view.phase ? describe(view.phase) : ''}</Text>
                </TimerRing>
                <View style={styles.buttons}>
                    {button(t('back'), () => skip(-1), <PreviousIcon color={colors.text} />, 'timer-back')}
                    {isPaused
                        ? button(t('goOn'), togglePause, <PlayIcon color={colors.onPrimary} size={38} />, 'timer-pause', true)
                        : button(t('pause'), togglePause, <PauseIcon color={colors.onPrimary} />, 'timer-pause', true)}
                    {button(t('forward'), () => skip(1), <NextIcon color={colors.text} />, 'timer-next')}
                </View>
            </View>
            {/* Its room stays after the last set, so that the ring does not move. */}
            <Card style={[styles.next, view.next ? null : styles.hidden]} testID="timer-up-next">
                <View style={styles.nextWords}>
                    <Text style={styles.nextLabel}>{t('next')}</Text>
                    <Text style={styles.nextName} numberOfLines={1}>{view.next ? nameNext(view.next) : ''}</Text>
                </View>
                <Text style={styles.nextTime}>{view.next ? (measure === 'rounds' ? words.minutes(toMinutes(view.next.seconds)) : words.seconds(view.next.seconds)) : ''}</Text>
            </Card>
        </View>
    );
};

/**
 * The timer for sets that are held and for rounds, over the whole screen: the time left as a ring, what comes next, and
 * buttons to stop it and to go on or back. A set that runs out is confirmed at once; after the last one the timer closes.
 * @param props - Component props, see {@link HoldTimerSheetProps}
 * @returns The page
 */
const HoldTimerSheet = ({ start, ...props }: HoldTimerSheetProps): ReactElement => {
    const exercise = props.workout.exercises.find(({ id }) => id === start?.exerciseId);
    return (
        <PageSheet visible={props.visible} onClose={props.onClose}>
            {start && exercise ? <Timer key={start.key} {...props} exercise={exercise} from={start.set} /> : null}
        </PageSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    page: { flex: 1, paddingHorizontal: PAGE_PADDING, paddingTop: 16, paddingBottom: 24, gap: 16 },
    sections: { flexDirection: 'row', gap: 4 },
    section: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.track },
    sectionDone: { backgroundColor: colors.primary },
    middle: { flex: 1, justifyContent: 'center', gap: 26 },
    name: { fontFamily: FONT_FAMILY.display700, fontSize: 30, lineHeight: 35, textAlign: 'center', color: colors.text },
    time: { fontFamily: FONT_FAMILY.display700, fontSize: 72, lineHeight: 76, fontVariant: ['tabular-nums'], color: colors.text },
    place: { ...TEXT.meal, fontSize: 17, marginTop: 6, color: colors.textSecondary },
    buttons: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22 },
    button: { ...smallSurface(colors), width: SMALL_BUTTON, height: SMALL_BUTTON, borderRadius: SMALL_BUTTON / 2, alignItems: 'center', justifyContent: 'center' },
    main: { width: MAIN_BUTTON, height: MAIN_BUTTON, borderRadius: MAIN_BUTTON / 2, borderWidth: 0, backgroundColor: colors.primary },
    next: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 14 },
    hidden: { opacity: 0 },
    nextWords: { flex: 1 },
    nextLabel: { ...TEXT.secondary, color: colors.textSecondary },
    nextName: { ...TEXT.listItem, color: colors.text },
    nextTime: { ...TEXT.button, color: colors.textSecondary },
});

export default HoldTimerSheet;
