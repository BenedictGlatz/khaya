/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { ASSISTANT_ROOM } from '@features/assistant/assistantRoom';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { playSound } from '@core/sound';
import type { ISODate } from '@core/storage/types';
import { calendarDay } from '@core/training';
import type { CalendarDay, Workout } from '@core/training';
import { messageAlert } from '@core/utils/confirmAlert';
import { monthOf, monthsFrom } from '@core/utils/months';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import type { RootScreenProps } from '@navigation/types';
import BackButton from '@shared/BackButton';
import BottomBarSpace from '@shared/BottomBarSpace';
import ScreenHeader from '@shared/ScreenHeader';
import SwipePages from '@shared/SwipePages';
import TopFade from '@shared/TopFade';
import { useToday } from '@shared/useToday';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { CARD_GAP, PAGE_PADDING } from '@theme/surfaces';
import { CalendarLegend, DayUnits, MonthCard } from '../TrainingCalendar';
import WorkoutLogSheet from '../WorkoutLogSheet';
import { useTraining } from '../useTraining';
import { useTrainingWords } from '../useTrainingWords';
import { firstMonth } from './months';
import strings from './TrainingCalendarScreen.i18n';

/**
 * The training calendar, opened from the week on the Training tab: a month with how each day went by the plan of that
 * time, and what was planned and done on the day chosen. A training missed can be logged for its day.
 * @param props - Screen props from the navigator
 * @returns The page
 */
const TrainingCalendarScreen = ({ navigation }: RootScreenProps<'TrainingCalendar'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const today = useToday();
    const training = useTraining();
    const { history, workouts, splits } = training;
    const [month, setMonth] = useState<ISODate>(() => monthOf(today));
    const [selected, setSelected] = useState<ISODate>(today);
    // The workout in the sheet. It stays while the sheet slides away.
    const [opened, setOpened] = useState<Workout | null>(null);
    const [isLogOpen, setIsLogOpen] = useState(false);

    const dayOf = useMemo(() => {
        // Each month is drawn three times while it is swiped, and a day looks through every workout.
        const known = new Map<ISODate, CalendarDay>();
        return (date: ISODate): CalendarDay => {
            const day = known.get(date) ?? calendarDay(date, today, history, workouts);
            known.set(date, day);
            return day;
        };
    }, [today, history, workouts]);

    const first = firstMonth(workouts, today);
    const previous = month > first ? () => setMonth(monthsFrom(month, -1)) : undefined;
    const next = month < monthOf(today) ? () => setMonth(monthsFrom(month, 1)) : undefined;
    // A training of another plan of the user can be logged too, as long as it is still there.
    const dayById = (id: string) => splits.flatMap(split => split.days).find(day => day.id === id);

    const orWarn = async (change: Promise<boolean>): Promise<boolean> => {
        const saved = await change;
        if (!saved) messageAlert(t('common:error'), t('errorSave'), 'warning');
        return saved;
    };
    const log = async (id: string): Promise<void> => {
        const day = dayById(id);
        if (day && await orWarn(training.logDay(day, selected))) playSound('done');
    };

    return (
        <SafeAreaView edges={TAB_SCREEN_EDGES} testID="screen-training-calendar" style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <ScreenHeader title={t('title')} leading={<BackButton onPress={() => navigation.goBack()} testID="calendar-back" />} />
                {/* As wide as the screen, so that the neighbouring months come in from its edges. */}
                <View style={styles.months}>
                    <SwipePages
                        pageKey={month}
                        onPrevious={previous}
                        onNext={next}
                        // Else the card's shadow would end at the edge of the area.
                        isClipped={false}
                        testID="calendar-swipe"
                        renderPage={step => (
                            <View style={styles.month}>
                                <MonthCard
                                    month={step === 0 ? month : monthsFrom(month, step)}
                                    weekStartDay={training.weekStartDay}
                                    today={today}
                                    dayOf={dayOf}
                                    selected={selected}
                                    onSelect={setSelected}
                                    onPrevious={previous}
                                    onNext={next}
                                />
                            </View>
                        )}
                    />
                </View>
                <CalendarLegend />
                <DayUnits
                    day={dayOf(selected)}
                    summaryOf={words.done}
                    canLog={id => dayById(id) !== undefined}
                    onLog={id => { void log(id); }}
                    onOpen={workout => {
                        setOpened(workout);
                        setIsLogOpen(true);
                    }}
                />
            </ScrollView>
            <BottomBarSpace />
            <WorkoutLogSheet
                visible={isLogOpen}
                workout={opened}
                onDelete={id => {
                    setIsLogOpen(false);
                    void orWarn(training.removeWorkout(id));
                }}
                onClose={() => setIsLogOpen(false)}
            />
            <TopFade />
        </SafeAreaView>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: { flex: 1, paddingTop: TOP_FADE_HEIGHT, backgroundColor: colors.background },
    content: { paddingHorizontal: PAGE_PADDING, paddingTop: 16, paddingBottom: 24 + ASSISTANT_ROOM, gap: CARD_GAP },
    // Above what follows: a longer month reaches over it while it slides in.
    months: { marginHorizontal: -PAGE_PADDING, zIndex: 1 },
    month: { paddingHorizontal: PAGE_PADDING },
});

export default TrainingCalendarScreen;
