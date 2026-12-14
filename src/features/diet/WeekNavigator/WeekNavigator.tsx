/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useRef } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, PanResponder } from 'react-native';
import type { PanResponderGestureState } from 'react-native';
import { WEEK_SWIPE_START_PX } from '@core/constants';
import { usePauseTabSwipe } from '@navigation/usePauseTabSwipe';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '@features/diet/DietIcons';
import { weekSwipeStep } from '@features/diet/weekSwipe';
import strings from './WeekNavigator.i18n';

/** Props of {@link WeekNavigator}. */
export interface WeekNavigatorProps {
    /** Month and year of the week shown, e.g. 'December 2026'. */
    title: string;
    /** Whether the week shown is not this week; then a "today" hint appears. */
    isAwayFromToday: boolean;
    onPrevious: () => void;
    onNext: () => void;
    onToday: () => void;
    onOpenCalendar: () => void;
}

// A move that is more sideways than up or down, and far enough to be meant.
const isSidewaysSwipe = (gesture: PanResponderGestureState): boolean =>
    Math.abs(gesture.dx) > WEEK_SWIPE_START_PX && Math.abs(gesture.dx) > Math.abs(gesture.dy);

/**
 * Arrows to the previous and next week, the month as a button back to today,
 * and a button opening the month calendar. A sideways swipe on the bar turns
 * the week too (left: next, right: previous); while a finger is on it, the
 * swipe between tabs pauses, so the bar gets the swipe and the rest of the
 * screen still changes the tab.
 * @param props - Component props, see {@link WeekNavigatorProps}
 * @returns The rendered navigation row
 */
const WeekNavigator = ({ title, isAwayFromToday, onPrevious, onNext, onToday, onOpenCalendar }: WeekNavigatorProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const tabSwipe = usePauseTabSwipe();

    // The responder is made once; the latest callbacks are read through a ref.
    const latest = useRef({ onPrevious, onNext, resumeTabSwipe: tabSwipe.resume });
    latest.current = { onPrevious, onNext, resumeTabSwipe: tabSwipe.resume };
    const swipe = useRef(PanResponder.create({
        // Capture: a sideways move started on an arrow or the month still turns the week.
        onMoveShouldSetPanResponderCapture: (_event, gesture) => isSidewaysSwipe(gesture),
        onPanResponderTerminationRequest: () => false,
        onPanResponderRelease: (_event, gesture) => {
            const step = weekSwipeStep(gesture.dx, gesture.vx);
            if (step === 1) latest.current.onNext();
            if (step === -1) latest.current.onPrevious();
            latest.current.resumeTabSwipe();
        },
        onPanResponderTerminate: () => latest.current.resumeTabSwipe(),
    })).current;

    return (
        <View
            testID="week-navigator"
            style={styles.row}
            onTouchStart={tabSwipe.pause}
            onTouchEnd={tabSwipe.resume}
            onTouchCancel={tabSwipe.resume}
            {...swipe.panHandlers}
        >
            <TouchableOpacity style={styles.arrow} onPress={onPrevious} accessibilityRole="button" accessibilityLabel={t('previousWeek')}>
                <ChevronLeftIcon color={colors.text} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.title} onPress={onToday} accessibilityRole="button">
                <Text style={styles.titleText}>{title}</Text>
                {isAwayFromToday ? <Text style={styles.todayHint}>{t('today')}</Text> : null}
            </TouchableOpacity>

            <TouchableOpacity style={styles.arrow} onPress={onNext} accessibilityRole="button" accessibilityLabel={t('nextWeek')}>
                <ChevronRightIcon color={colors.text} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.calendarButton} onPress={onOpenCalendar} accessibilityRole="button" accessibilityLabel={t('openCalendar')}>
                <CalendarIcon color={colors.primary} />
            </TouchableOpacity>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    arrow: {
        padding: 8,
    },
    title: {
        flex: 1,
        alignItems: 'center',
    },
    titleText: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.text,
    },
    todayHint: {
        fontSize: 12,
        marginTop: 2,
        color: colors.primary,
    },
    calendarButton: {
        padding: 10,
        borderRadius: 10,
        backgroundColor: colors.surface,
    },
});

export default WeekNavigator;
