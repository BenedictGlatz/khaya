/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import type { Gain, Workout } from '@core/training';
import { WEEKDAY_KEYS } from '@core/utils/dates';
import { weekdayOf } from '@core/utils/weekdays';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { useReducedMotion } from '@shared/useReducedMotion';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { CARD_EDGE_WIDTH, CARD_RADIUS, cardSurface } from '@theme/surfaces';
import { DONE_MOTION_MS, useSpotInWindow } from '../WorkoutDone';
import type { WindowPoint } from '../WorkoutDone';
import { HEART_PATH } from './heart';
import TreeDayRow from './TreeDayRow';
import { Branch, Foliage, HoldingArm, Hole, PeekingChameleon, Trunk, Twig } from './TreeDrawing';
import TreePlayButton from './TreePlayButton';
import strings from './TrainingTree.i18n';
import { treeColors } from './treeColors';
import { DAY_CHANGE_DELAY_MS, DAY_CHANGE_MS, TICK_MS, TICK_TO_NEXT_MS, dayChangeFrame, rollingLabel, tickFrame } from './treeMotion';
import type { ChameleonReach } from './treeMotion';
import { changedRows, nextRow } from './treeRows';
import type { TreeRow } from './treeRows';
import { FIRST_ROW_TOP, ROW_HEIGHT, TRUNKS, TRUNK_X } from './treeShapes';
import { useMotionClock } from './useMotionClock';

const OUT: ChameleonReach = { tail: 1, head: 1, arm: 1 };
const CHECKBOX_SIZE = 48;
// After a workout the page slides back first.
const RETURN_DELAY_MS = 300;
// The chameleon sits a little lower than the middle of its row.
const CHAMELEON_DROP = 4;
const middleOf = (place: number): number => FIRST_ROW_TOP + ROW_HEIGHT * (place + 0.5);

/** Props of {@link TrainingTree}. */
export interface TrainingTreeProps {
    /** The rows of today, see `treeRows`. */
    rows: readonly TreeRow[];
    /** The rows as they were yesterday, to play the change of day from; null to show today at once. */
    rowsBefore: readonly TreeRow[] | null;
    /** Whether its page is in front. Until then the tree still shows yesterday, and the change of day waits. */
    isShown: boolean;
    /** Called when the change of day begins, so that it is not played again. */
    onDayChange: () => void;
    /** A hole or a branch was tapped: log the training as done, or take it back. */
    onToggle: (row: TreeRow) => void;
    /** The play button of a training, or of a rest day. */
    onPlay: (row: TreeRow) => void;
    /** A name was tapped, to open the training. */
    onOpen: (row: TreeRow) => void;
    /** The training under way, whose button goes on with it. */
    openDayId: string | null;
    /** What went better in a workout than the time before, said under its name today. */
    gainOf?: (workout: Workout) => Gain | null;
    /** The workout whose "Done!" lies over the page or shrinks into the tree right now, or null. */
    doneWorkoutId?: string | null;
    /** Called with where the branch of that workout will grow, in the window. */
    onSpot?: (spot: WindowPoint) => void;
}

type TreeMotion = { is: 'dayChange' } | { is: 'tick'; key: string };

/**
 * The tree on the Training tab: yesterday, today and the days after as rows along a trunk. Trainings to do are holes in it,
 * done ones branches: today's on the right in front, yesterday's on the left behind. The chameleon looks out beside the
 * next one. On a new day the tree turns, and everything moves up by yesterday's trainings.
 * @param props - Component props, see {@link TrainingTreeProps}
 * @returns The card
 */
const TrainingTree = ({ rows, rowsBefore, isShown, onDayChange, onToggle, onPlay, onOpen, openDayId, gainOf, doneWorkoutId = null, onSpot }: TrainingTreeProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const { t, language } = useTranslations(strings);
    const isReduced = useReducedMotion();
    const { motion: running, play } = useMotionClock<TreeMotion>();
    const motion = isReduced ? null : running;

    useEffect(() => {
        if (!rowsBefore || !isShown) return;
        play({ is: 'dayChange' }, DAY_CHANGE_MS, DAY_CHANGE_DELAY_MS);
        onDayChange();
    // Once for each change of day, whatever else changes meanwhile.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
    }, [rowsBefore !== null && isShown]);

    // A training done in the workout page since the tree was last seen gets its branch in front of the user, as one that is ticked here.
    const doneBefore = useRef<readonly string[] | null>(null);
    const landingKey = doneWorkoutId === null ? undefined : rows.find(row => row.when === 'today' && row.workout?.id === doneWorkoutId)?.key;
    useLayoutEffect(() => {
        if (!isShown) return;
        const done = rows.filter(row => row.when === 'today' && row.workout && !row.workout.quick).map(({ key }) => key);
        // The one that "Done!" shrinks into counts as new also when the tree was not seen before, as after a start from Start.
        const added = done.find(key => (doneBefore.current ? !doneBefore.current.includes(key) : key === landingKey));
        doneBefore.current = done;
        if (added && !rowsBefore && !isReduced) play({ is: 'tick', key: added }, nextRow(rows) < 0 ? TICK_MS : TICK_TO_NEXT_MS, landingKey ? DONE_MOTION_MS.land : RETURN_DELAY_MS);
    }, [rows, rowsBefore, isShown, isReduced, play, landingKey]);

    const card = useRef<View>(null);
    const landingPlace = isShown ? -1 : rows.findIndex(({ key }) => key === landingKey);
    useSpotInWindow(card, landingPlace < 0 ? null : { x: CARD_EDGE_WIDTH + TRUNK_X, y: CARD_EDGE_WIDTH + middleOf(landingPlace) }, spot => onSpot?.(spot));

    // The rows of the last change of day stay until it is over, although `rowsBefore` is null again by then.
    const [kept, setKept] = useState(rowsBefore);
    if (rowsBefore && kept?.[0]?.key !== rowsBefore[0]?.key) setKept(rowsBefore);

    const changeMs = motion?.kind.is === 'dayChange' ? motion.ms : rowsBefore && !isReduced ? 0 : null;
    const change = changeMs === null || !kept ? null : changedRows(kept, rows);
    const units = change?.gone.length ?? 0;
    const day = dayChangeFrame(change ? changeMs ?? 0 : DAY_CHANGE_MS, units);
    const tickedKey = motion?.kind.is === 'tick' ? motion.kind.key : null;
    const tick = motion && tickedKey ? tickFrame(motion.ms) : null;

    const next = nextRow(rows);
    const paint = { tree: treeColors(isDarkMode), accent: colors.primary };
    const trunk = TRUNKS[rows.length > 5 ? 6 : 5];
    // Where a row is right now; those that go stand above the ones that stay.
    const placeNow = (index: number): number => index + units - day.shift / ROW_HEIGHT;

    const whenOf = (row: TreeRow): string => {
        if (row.when !== 'ahead') return t(row.when);
        return t(`common:weekday_${WEEKDAY_KEYS[weekdayOf(row.date)] ?? 'sun'}`);
    };
    const firstAhead = rows.find(row => row.when === 'ahead')?.date;
    const labelOf = (row: TreeRow, tomorrow = firstAhead): string => (row.date === tomorrow ? t('tomorrow') : whenOf(row));
    const nameOf = (row: TreeRow): string => row.name ?? t('restDay');
    const detailOf = (row: TreeRow): { text: string; figure: string; opacity: number } | undefined => {
        const gain = row.when === 'today' && row.workout && !change ? gainOf?.(row.workout) : null;
        if (!gain) return undefined;
        const figure = gain.by === 'kg' ? t('gainKg', { amount: gain.amount.toLocaleString(language, { maximumFractionDigits: 2 }) }) : t('gainReps', { count: gain.amount });
        return { text: gain.name, figure, opacity: tick && row.key === tickedKey ? tick.leaves : 1 };
    };
    const isBranch = (row: TreeRow): boolean => row.workout !== null && row.when !== 'ahead';

    const toggle = (row: TreeRow): void => {
        if (!row.workout && row.when === 'today' && !isReduced) {
            const isLast = rows.filter(other => other.when === 'today' && !other.workout).length === 1;
            play({ is: 'tick', key: row.key }, isLast ? TICK_MS : TICK_TO_NEXT_MS);
        }
        onToggle(row);
    };

    const chameleonAt = (place: number, reach: ChameleonReach, mood: 'awake' | 'asleep' | 'happy') => ({ y: middleOf(place) + CHAMELEON_DROP, reach, mood, accent: colors.primary });
    const tickedPlace = rows.findIndex(row => row.key === tickedKey);
    const restsToday = rows[next]?.day === null;
    const seats = tick && tickedPlace >= 0
        ? [chameleonAt(tickedPlace, tick.here, 'happy'), ...(next >= 0 ? [chameleonAt(next, tick.next, 'awake')] : [])]
        : next >= 0 ? [chameleonAt(next, change ? day.chameleon : OUT, restsToday ? 'asleep' : 'awake')] : [];
    // Only one of them is out at a time; the clips inside have fixed names.
    const seat = seats.find(({ reach }) => reach.tail > 0 || reach.head > 0);

    const growth = rows.map((row, index) => {
        if (!isBranch(row)) return null;
        const y = middleOf(placeNow(index));
        if (row.when === 'yesterday') return <Twig key={row.key} y={y} scale={change ? day.twig : 1} paint={paint} />;
        const isGrowing = tick && row.key === tickedKey;
        return <Branch key={row.key} y={y} scale={isGrowing ? tick.branch : 1} leaves={isGrowing ? tick.leaves : 1} paint={paint} />;
    });
    // What yesterday looked like: its branches in front, and the twig of the day before.
    const turning = change ? [...change.gone, rows[0]].map((row, index) => {
        if (!row || !isBranch(row)) return null;
        const y = middleOf(index - day.shift / ROW_HEIGHT);
        return index === 0
            ? <Twig key={`old ${row.key}`} y={y} scale={day.oldTwig.scale} opacity={day.oldTwig.opacity} paint={paint} />
            : <Branch key={`old ${row.key}`} y={y} scale={day.branch} paint={paint} />;
    }) : null;

    const holes = [...(change?.gone ?? []).map((row, index) => ({ row, place: index - units, isNext: false })), ...rows.map((row, index) => ({ row, place: index, isNext: row.when === 'today' && row.day !== null }))]
        .filter(({ row }) => !isBranch(row) || (tick !== null && row.key === tickedKey))
        .map(({ row, place, isNext }) => (
            <Hole
                key={row.key}
                y={middleOf(placeNow(place))}
                isRest={row.name === null}
                next={isNext ? change ? day.ring : 1 : 0}
                opacity={row.key === tickedKey ? tick?.hole : 1}
                paint={paint}
            />
        ));

    const buttonOf = (row: TreeRow, index: number): ReactElement | undefined => {
        if (row.when !== 'today' || row.workout) return undefined;
        const isOpen = row.day !== null && row.day.id === openDayId;
        const label = row.day === null ? t('trainAnyway') : t(isOpen ? 'goOn' : 'start', { name: nameOf(row) });
        return <TreePlayButton isMain={index === next && row.day !== null} label={label} onPress={() => onPlay(row)} arrival={change ? day.button : 1} testID={`tree-play-${index}`} />;
    };

    return (
        <View ref={card} collapsable={false} style={styles.card} testID="training-tree">
            <View style={[styles.inside, { height: trunk.height }]}>
                <View style={StyleSheet.absoluteFill} pointerEvents="none">
                    <Svg width="100%" height={trunk.height}>
                        {seat ? <PeekingChameleon {...seat} /> : null}
                        {tick ? tick.hearts.map((heart, index) => (
                            <G key={index} transform={`translate(${heart.x} ${(middleOf(tickedPlace) + heart.y).toFixed(2)}) scale(${heart.scale.toFixed(3)})`} opacity={heart.opacity}>
                                <Path d={HEART_PATH} fill={colors.protein} />
                            </G>
                        )) : null}
                        {turning}
                        {growth}
                        <Trunk shape={trunk} bark={change ? day.bark : 0} colors={paint.tree} />
                        {holes}
                    </Svg>
                </View>

                {change?.gone.map((row, index) => (
                    <TreeDayRow
                        key={`gone ${row.key}`}
                        name={nameOf(row)}
                        top={FIRST_ROW_TOP + placeNow(index - units) * ROW_HEIGHT}
                        emphasis={index === 0 ? 0 : 1}
                        isQuiet={index === 0}
                        label={t(index === 0 ? 'yesterday' : 'today')}
                        opacity={day.gone}
                        accessibilityLabel=""
                    />
                ))}
                {rows.map((row, index) => {
                    const button = buttonOf(row, index);
                    const before = change?.before[index];
                    const labelBefore = before ? before.when === 'today' ? t('today') : labelOf(before, change?.before.find(other => other?.when === 'ahead')?.date) : null;
                    const label = button ? null : labelOf(row);
                    // It becomes today's, stops being today's, or stays as it is.
                    const emphasis = row.when === 'today' ? day.name : row.when === 'yesterday' && change ? 1 - day.name : 0;
                    return (
                        // By its name too: a new one is measured afresh.
                        <TreeDayRow
                            key={`${row.key} ${nameOf(row)}`}
                            name={nameOf(row)}
                            top={FIRST_ROW_TOP + placeNow(index) * ROW_HEIGHT}
                            emphasis={emphasis}
                            isQuiet={row.name === null || row.when === 'yesterday'}
                            detail={detailOf(row)}
                            label={label}
                            button={button}
                            rolling={change && labelBefore && labelBefore !== label ? { before: labelBefore, at: rollingLabel(changeMs ?? 0, index) } : undefined}
                            onPress={row.day === null ? undefined : () => onOpen(row)}
                            accessibilityLabel={t(row.workout ? 'doneRow' : 'openRow', { when: labelOf(row), name: nameOf(row) })}
                        />
                    );
                })}

                <View style={StyleSheet.absoluteFill} pointerEvents="none">
                    <Svg width="100%" height={trunk.height}>
                        {seat ? <HoldingArm y={seat.y} reach={seat.reach} accent={seat.accent} /> : null}
                        <Foliage colors={paint.tree} />
                    </Svg>
                </View>

                {change ? null : rows.map((row, index) => (row.when === 'ahead' || row.day === null ? null : (
                    <Pressable
                        key={row.key}
                        onPress={withTapFeedback(() => toggle(row))}
                        style={[styles.checkbox, { top: middleOf(index) - CHECKBOX_SIZE / 2 }]}
                        accessibilityRole="checkbox"
                        aria-checked={row.workout !== null}
                        accessibilityLabel={t(row.when === 'yesterday' && !row.workout ? 'logYesterday' : 'done', { name: nameOf(row) })}
                        testID={`tree-check-${index}`}
                    >
                        <HapticTap />
                    </Pressable>
                )))}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    // The same rim in both themes, so that the drawing has the same room; in light mode it cannot be told from the card.
    card: { ...cardSurface(colors, isDarkMode), borderWidth: CARD_EDGE_WIDTH, borderColor: isDarkMode ? colors.edge : colors.surface },
    inside: { overflow: 'hidden', borderRadius: CARD_RADIUS - CARD_EDGE_WIDTH },
    checkbox: { position: 'absolute', left: TRUNK_X - CHECKBOX_SIZE / 2, width: CHECKBOX_SIZE, height: CHECKBOX_SIZE },
});

export default TrainingTree;
