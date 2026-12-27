/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { DRAG_LONG_PRESS_MS } from '@core/constants';
import { MAX_REST_DAYS, MAX_UNITS_PER_DAY, rhythmStepOn, withDayMoved } from '@core/training';
import type { RhythmStep as Step, TrainingSplit } from '@core/training';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import IconButton from '@shared/IconButton';
import { MinusIcon, PlusIcon } from '@shared/icons';
import { useDragReorder } from '@shared/useDragReorder';
import type { DragReorder } from '@shared/useDragReorder';
import { useToday } from '@shared/useToday';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import DragGrip from '../DragGrip';
import HintNote from '../HintNote';
import { useMenuAnchor } from '../PopupMenu';
import RhythmRail, { RAIL_WIDTH } from './RhythmRail';
import DoneButton from './DoneButton';
import StepPage, { STEP_PADDING } from './StepPage';
import TrainingLink from './TrainingLink';
import UnitsMenu from './UnitsMenu';
import { ROW_HEIGHTS, railNodes, rhythmRows } from './rhythmRows';
import type { RhythmRow } from './rhythmRows';
import strings from './PlanSheet.i18n';

/** Props of {@link RhythmStep}. */
export interface RhythmStepProps {
    split: TrainingSplit;
    /** Opens a training. */
    onOpen: (dayId: string) => void;
    /** Makes a day of the rhythm today's. */
    onToday: (step: Step) => void;
    /** Moves a training to another place among all. */
    onMove: (from: number, to: number) => void;
    /** More or fewer rest days after a day, named by its first training. */
    onRest: (leadId: string, by: number) => void;
    /** Puts a training onto a day or takes it off. */
    onShare: (leadId: string, dayId: string, isIn: boolean) => void;
    /** Makes a new training: on the day of another, or on one of its own at the end. */
    onNew: (leadId: string | null) => void;
    /** Closes the sheet. */
    onDone: () => void;
    /** Tells whether a row is being dragged, as the finger then is not for a swipe. */
    onDragging: (isDragging: boolean) => void;
}

interface RowProps extends Omit<RhythmStepProps, 'onDone' | 'onDragging'> {
    row: RhythmRow;
    index: number;
    today: Step | null;
    drag: DragReorder;
}

const Row = ({ row, index, today, drag, split, onOpen, onToday, onMove, onRest, onShare, onNew }: RowProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { ref, anchor, open, close } = useMenuAnchor();
    const { day, lead, group, number } = row;
    const isLead = day.id === lead.id;
    const isTodaysDay = today?.day.id === lead.id;
    const rest = lead.restAfter ?? 0;
    const todayTag = <View style={styles.today}><Text style={styles.todayText}>{t('today')}</Text></View>;
    const isNow = (atRest: boolean): boolean => isTodaysDay && today.rest > 0 === atRest;

    return (
        <Animated.View onLayout={drag.rowLayout(index)} style={[styles.item, drag.rowMotion(index), drag.draggedIndex === index ? styles.pickedUp : null]}>
            <View style={[styles.row, { height: isLead ? ROW_HEIGHTS.lead : ROW_HEIGHTS.also }]}>
                <Pressable
                    style={styles.nameButton}
                    onPress={() => onOpen(day.id)}
                    onLongPress={() => drag.start(index)}
                    onPressIn={drag.pressIn}
                    onPressOut={drag.release}
                    delayLongPress={DRAG_LONG_PRESS_MS}
                    accessibilityRole="button"
                    accessibilityLabel={`${t('dayNumber', { number })}: ${day.name}${isNow(false) ? `, ${t('today')}` : ''}`}
                    testID={`rhythm-${index + 1}`}
                >
                    <TrainingLink day={day} isToday={isLead && isNow(false)} />
                </Pressable>
                {isLead ? (
                    <View ref={ref} collapsable={false}>
                        <Pressable style={styles.plus} onPress={() => open()} accessibilityRole="button" accessibilityLabel={t('addToDay', { number })} testID={`rhythm-${index + 1}-add`}>
                            <PlusIcon color={colors.primaryText} size={20} strokeWidth={2.8} />
                        </Pressable>
                        <UnitsMenu
                            anchor={anchor}
                            title={t('dayNumber', { number })}
                            days={split.days}
                            chosen={group.map(unit => unit.id)}
                            canBeEmpty={false}
                            onToggle={dayId => {
                                const isIn = !group.some(unit => unit.id === dayId);
                                // Without its first training the day has another name and another row.
                                if (dayId === lead.id) close();
                                onShare(lead.id, dayId, isIn);
                            }}
                            onNew={() => onNew(lead.id)}
                            onClose={close}
                        />
                    </View>
                ) : null}
                <DragGrip label={t('move', { name: day.name })} upLabel={t('moveUp')} downLabel={t('moveDown')} onPickUp={() => drag.start(index)} onRelease={drag.release} onMove={by => onMove(index, index + by)} testID={`rhythm-${index + 1}-grip`} />
            </View>
            {row.isLast && rest === 0 ? (
                <Pressable style={styles.addRest} onPress={withTapFeedback(() => onRest(lead.id, 1))} accessibilityRole="button" accessibilityLabel={t('moreRest')} testID={`rhythm-rest-${number}-more`}>
                    <PlusIcon color={colors.primaryText} size={15} strokeWidth={3.2} />
                    <Text style={styles.addRestText}>{t('rest')}</Text>
                    <HapticTap />
                </Pressable>
            ) : null}
            {row.isLast && rest > 0 ? (
                <View style={[styles.row, { height: ROW_HEIGHTS.rest }]}>
                    <Pressable style={styles.nameButton} onPress={withTapFeedback(() => onToday({ day: lead, rest: 1 }))} disabled={isNow(true)} accessibilityRole="button" accessibilityHint={isNow(true) ? undefined : t('makeToday')} testID={`rhythm-rest-${number}`}>
                        <Text style={styles.restName}>{t('rest')}</Text>
                        {isNow(true) ? todayTag : <HapticTap />}
                    </Pressable>
                    <View style={styles.stepper}>
                        <IconButton haptic onPress={() => onRest(lead.id, -1)} accessibilityLabel={t('lessRest')} testID={`rhythm-rest-${number}-less`}><MinusIcon color={colors.text} size={18} strokeWidth={2.8} /></IconButton>
                        <Text style={styles.restCount} testID={`rhythm-rest-${number}-count`}>{rest}</Text>
                        <IconButton haptic onPress={() => onRest(lead.id, 1)} disabled={rest >= MAX_REST_DAYS} accessibilityLabel={t('moreRest')} testID={`rhythm-rest-${number}-more`}><PlusIcon color={colors.text} size={18} strokeWidth={2.8} /></IconButton>
                    </View>
                </View>
            ) : null}
        </Animated.View>
    );
};

/**
 * The view "Ablauf" of a plan in a rhythm: its days in a loop with the rests between them. A tap on a training opens it, one on the
 * day's number or its rest makes that today's, the plus puts another training on the day, the grip moves a training.
 * @param props - Component props, see {@link RhythmStepProps}
 * @returns The page
 */
const RhythmStep = (props: RhythmStepProps): ReactElement => {
    const { split, onToday, onMove, onNew, onDone, onDragging, ...others } = props;
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const date = useToday();
    // The order just dropped, shown until it is stored: the rows must not jump back in between.
    const [moved, setMoved] = useState<{ from: TrainingSplit; to: TrainingSplit } | null>(null);
    const shown = moved?.from === split ? moved.to : split;
    const move = (from: number, to: number): void => {
        setMoved({ from: split, to: withDayMoved(split, from, to) });
        onMove(from, to);
    };
    const drag = useDragReorder(shown.days.length, move);
    const isDragging = drag.draggedIndex !== null;
    useEffect(() => {
        onDragging(isDragging);
        return () => onDragging(false);
    }, [isDragging, onDragging]);
    const rows = rhythmRows(shown.days);
    const today = rhythmStepOn(shown, date);
    const { nodes, height } = railNodes(rows, today);

    return (
        <StepPage
            title={t('rhythm')}
            canScroll={!isDragging}
            action={<IconButton onPress={() => onNew(null)} accessibilityLabel={t('newTraining')} haptic testID="rhythm-new"><PlusIcon color={colors.text} size={20} strokeWidth={2.6} /></IconButton>}
            footer={<DoneButton title={t('finished')} onPress={onDone} testID="flow-done" />}
            testID="plan-flow"
        >
            {rows.length === 0 ? <Text style={styles.empty}>{t('noDays')}</Text> : null}
            <View style={styles.list}>
                <View {...drag.panHandlers}>
                    {rows.map((row, index) => <Row key={row.day.id} {...others} onToday={onToday} onNew={onNew} split={shown} onMove={move} row={row} index={index} today={today} drag={drag} />)}
                </View>
                {/* Above the rows, which reach under it: its numbers can be tapped. */}
                <RhythmRail nodes={nodes} height={height} onToday={number => { const lead = rows.find(row => row.number === number)?.lead; if (lead) onToday({ day: lead, rest: 0 }); }} />
            </View>
            <View style={styles.hint}>
                <HintNote testID="plan-today-hint">{t('todayHint')}</HintNote>
                <HintNote testID="plan-limit-hint">{t('limitHint', { max: MAX_UNITS_PER_DAY })}</HintNote>
            </View>
        </StepPage>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    list: { paddingTop: 4 },
    item: { marginLeft: RAIL_WIDTH, paddingRight: 9, backgroundColor: colors.surface },
    pickedUp: { borderRadius: 16, backgroundColor: colors.surfaceLight },
    row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    nameButton: { flex: 1, height: '100%', flexDirection: 'row', alignItems: 'center', gap: 10, userSelect: 'none' },
    today: { backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 },
    todayText: { ...TEXT.link, fontSize: 13, lineHeight: 17, color: colors.onPrimary },
    plus: { width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET, alignItems: 'center', justifyContent: 'center' },
    addRest: { height: ROW_HEIGHTS.addRest, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, paddingRight: 16 },
    addRestText: { ...TEXT.link, color: colors.primaryText },
    restName: { ...TEXT.button, fontFamily: FONT_FAMILY.body600, flex: 1, color: colors.textSecondary },
    restCount: { fontFamily: FONT_FAMILY.display700, fontSize: 19, minWidth: 26, textAlign: 'center', color: colors.text },
    stepper: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: 6 },
    hint: { paddingHorizontal: STEP_PADDING, paddingTop: 14, gap: 10 },
    empty: { ...TEXT.secondary, color: colors.textSecondary, textAlign: 'center', padding: 32 },
});

export default RhythmStep;
