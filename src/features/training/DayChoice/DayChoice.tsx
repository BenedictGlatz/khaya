/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { MAX_REST_DAYS, MAX_UNITS_PER_DAY } from '@core/training';
import type { TrainingDay } from '@core/training';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { MinusIcon, PlusIcon } from '@shared/icons';
import { useReducedMotion } from '@shared/useReducedMotion';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET, SMALL_EDGE_WIDTH, menuSurface } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { DAY_KEY_HEIGHT, DAY_KEY_WIDTH } from './DayKey';
import { CHOICE_GAP, choiceOutline } from './choiceOutline';
import strings from './DayChoice.i18n';

const ROW_HEIGHT = 47;
const NEW_HEIGHT = 50;
const REST_HEIGHT = 48;
const PADDING = 4;
const MARK_SIZE = 24;
const DIVIDER = 1.5;
const OPEN_MS = 130;
// How far it comes out from behind its key.
const SLIDE = 8;
// Solid after this share of it, so that the words under it do not shine through for long.
const SOLID_AFTER = 0.3;

/** Props of {@link DayChoice}. */
export interface DayChoiceProps {
    /** The key that opened it: its left upper corner in the list, what it says and its name for a screen reader. */
    x: number;
    y: number;
    label: string;
    name: string;
    isToday: boolean;
    keyTestID: string;
    /** How wide the list is; as much room as left of the key stays free on its right. */
    width: number;
    /** How far it reaches up beside the key, see `useDayChoice`. */
    offset: number;
    /** Every training of the plan, and the ids of those on the day in their order. */
    days: readonly TrainingDay[];
    chosen: readonly string[];
    /** Whether the last one can be taken away too: a weekday can be a rest day, a day of a rhythm needs a training. */
    canBeEmpty: boolean;
    onToggle: (dayId: string) => void;
    /** Makes a new training for the day. */
    onNew: () => void;
    /** The rest days after it, in a rhythm. */
    rest?: { count: number; onChange: (by: number) => void };
    onClose: () => void;
}

/**
 * How high the choice of a day is.
 * @param trainings - How many trainings the plan has
 * @param hasRest - Whether it sets the rest days too
 * @returns Its height
 */
export const choiceHeight = (trainings: number, hasRest: boolean): number => 2 * PADDING + trainings * ROW_HEIGHT + NEW_HEIGHT + (hasRest ? REST_HEIGHT : 0);

/**
 * The trainings of a day to choose from, in one shape with the day's key. Numbers say their order, a tap adds one at the end or
 * takes it away. With as many as a day can hold the others are grey.
 * @param props - Component props, see {@link DayChoiceProps}
 * @returns The key and the choice, to be put into the list over its rows
 */
const DayChoice = ({ x, y, label, name, isToday, keyTestID, width, offset, days, chosen, canBeEmpty, onToggle, onNew, rest, onClose }: DayChoiceProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const { t } = useTranslations(strings);
    const isStill = useReducedMotion();
    const shown = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        if (isStill) shown.setValue(1);
        else Animated.timing(shown, { toValue: 1, duration: OPEN_MS, useNativeDriver: false }).start();
    }, [shown, isStill]);

    // The chosen ones first, as they were when it opened: the rows must not move away from the finger.
    const [order] = useState(() => [...chosen, ...days.map(({ id }) => id).filter(id => !chosen.includes(id))]);
    const placeOf = (day: TrainingDay): number => (order.includes(day.id) ? order.indexOf(day.id) : order.length);
    const ordered = [...days].sort((one, other) => placeOf(one) - placeOf(other));
    const isFull = chosen.length >= MAX_UNITS_PER_DAY;

    const height = choiceHeight(days.length, rest !== undefined);
    const top = y - offset;
    const left = x + DAY_KEY_WIDTH + CHOICE_GAP;
    const right = width - x;
    // The drawing starts at the shape's own corner, with room for its rim.
    const outline = choiceOutline({ x: x + SMALL_EDGE_WIDTH, y: offset + SMALL_EDGE_WIDTH, right: right + SMALL_EDGE_WIDTH, height, offset });

    const renderRow = (day: TrainingDay): ReactElement => {
        const place = chosen.indexOf(day.id);
        const isChosen = place >= 0;
        const isDisabled = isChosen ? !canBeEmpty && chosen.length === 1 : isFull;
        return (
            <Pressable
                key={day.id}
                style={styles.row}
                onPress={withTapFeedback(() => onToggle(day.id))}
                disabled={isDisabled}
                accessibilityRole="checkbox"
                aria-checked={isChosen}
                testID={`unit-${days.indexOf(day) + 1}`}
            >
                <View style={[styles.mark, isChosen ? styles.number : styles.ring]}>{isChosen ? <Text style={styles.numberText}>{place + 1}</Text> : null}</View>
                <Text selectable={false} style={[styles.name, isDisabled && !isChosen ? styles.disabled : null]} numberOfLines={1}>{day.name}</Text>
                {isDisabled ? null : <HapticTap />}
            </Pressable>
        );
    };
    const renderStep = (by: 1 | -1, isDisabled: boolean): ReactElement => {
        const Icon = by > 0 ? PlusIcon : MinusIcon;
        return (
            <Pressable style={styles.step} onPress={withTapFeedback(() => rest?.onChange(by))} disabled={isDisabled} accessibilityRole="button" accessibilityLabel={t(by > 0 ? 'moreRest' : 'lessRest')} testID={by > 0 ? 'rest-more' : 'rest-less'}>
                <Icon color={isDisabled ? colors.textMuted : colors.text} size={18} strokeWidth={2.8} />
                {isDisabled ? null : <HapticTap />}
            </Pressable>
        );
    };

    return (
        <Animated.View style={[styles.choice, { top, height, width, opacity: shown.interpolate({ inputRange: [0, SOLID_AFTER, 1], outputRange: [0, 1, 1] }), transform: [{ translateX: shown.interpolate({ inputRange: [0, 1], outputRange: [-SLIDE, 0] }) }] }]} pointerEvents="box-none" testID="day-choice">
            {/* Only for its shadow: a drawing has none on every platform. */}
            <View style={[styles.shadow, { left, width: right - left }]} />
            <Svg width={width} height={height + 2 * SMALL_EDGE_WIDTH} style={styles.drawing} aria-hidden>
                <Path d={outline} fill={colors.surfaceLight} stroke={colors.edge} strokeWidth={SMALL_EDGE_WIDTH} strokeLinejoin="round" />
            </Svg>
            <Pressable style={[styles.key, { left: x, top: offset }]} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('close', { day: name })} aria-expanded testID={keyTestID}>
                <Text selectable={false} style={[styles.keyLabel, isToday ? styles.todayLabel : null]}>{label}</Text>
            </Pressable>
            <View style={[styles.rows, { left, width: right - left }]} accessibilityLabel={name}>
                {ordered.map(renderRow)}
                <Pressable style={[styles.row, styles.new, days.length > 0 ? styles.divided : null]} onPress={onNew} disabled={isFull} accessibilityRole="button" testID="unit-new">
                    <View style={styles.mark}><PlusIcon color={isFull ? colors.textMuted : colors.textSecondary} size={20} strokeWidth={2.8} /></View>
                    <Text selectable={false} style={[styles.newText, isFull ? styles.disabled : null]} numberOfLines={1}>{t('create')}</Text>
                </Pressable>
                {rest ? (
                    <View style={[styles.row, styles.rest, styles.divided]}>
                        <Text style={styles.restText} numberOfLines={1}>{t('restAfter')}</Text>
                        {renderStep(-1, rest.count === 0)}
                        <Text style={styles.restCount} testID="rest-count">{rest.count}</Text>
                        {renderStep(1, rest.count >= MAX_REST_DAYS)}
                    </View>
                ) : null}
            </View>
        </Animated.View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    choice: { position: 'absolute', left: 0 },
    shadow: { ...menuSurface(colors, isDarkMode), position: 'absolute', top: 0, bottom: 0, borderRadius: 22, borderWidth: 0 },
    drawing: { position: 'absolute', left: -SMALL_EDGE_WIDTH, top: -SMALL_EDGE_WIDTH, overflow: 'visible', pointerEvents: 'none' },
    key: { position: 'absolute', width: DAY_KEY_WIDTH, height: DAY_KEY_HEIGHT, alignItems: 'center', justifyContent: 'center' },
    keyLabel: { fontFamily: FONT_FAMILY.display600, fontSize: 17, color: colors.text },
    todayLabel: { color: colors.primaryText },
    rows: { position: 'absolute', top: PADDING, bottom: PADDING, paddingHorizontal: 16 },
    row: { height: ROW_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 12 },
    mark: { width: MARK_SIZE, height: MARK_SIZE, borderRadius: MARK_SIZE / 2, alignItems: 'center', justifyContent: 'center' },
    number: { backgroundColor: colors.primary },
    numberText: { ...TEXT.link, fontSize: 14, color: colors.onPrimary },
    ring: { borderWidth: SMALL_EDGE_WIDTH, borderColor: colors.textMuted },
    name: { ...TEXT.listItem, flex: 1, color: colors.text },
    divided: { borderTopWidth: DIVIDER, borderTopColor: colors.edge },
    new: { height: NEW_HEIGHT },
    newText: { ...TEXT.button, flex: 1, color: colors.textSecondary },
    disabled: { color: colors.textMuted },
    rest: { height: REST_HEIGHT, gap: 0 },
    restText: { ...TEXT.button, flex: 1, color: colors.text },
    restCount: { fontFamily: FONT_FAMILY.display700, fontSize: 18, minWidth: 18, textAlign: 'center', color: colors.text },
    // Its sign ends where the names' column does.
    step: { width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET, alignItems: 'center', justifyContent: 'center' },
});

export default DayChoice;
