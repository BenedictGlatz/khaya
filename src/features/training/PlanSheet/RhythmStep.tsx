/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { DRAG_LONG_PRESS_MS } from '@core/constants';
import { rhythmStepOn, withDayMoved } from '@core/training';
import type { TrainingSplit } from '@core/training';
import type { ISODate } from '@core/storage/types';
import { useDragReorder } from '@shared/useDragReorder';
import { useToday } from '@shared/useToday';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import DayChoice, { DAY_KEY_HEIGHT, Dimmable, choiceHeight, useDayChoice } from '../DayChoice';
import DragGrip from '../DragGrip';
import FlowFooter from './FlowFooter';
import RhythmRail, { RAIL_WIDTH } from './RhythmRail';
import RhythmStart from './RhythmStart';
import StepPage, { STEP_PADDING } from './StepPage';
import TrainingLink from './TrainingLink';
import { ROW_HEIGHTS, railNodes, rhythmRows } from './rhythmRows';
import type { RhythmRow } from './rhythmRows';
import strings from './PlanSheet.i18n';

/** Props of {@link RhythmStep}. */
export interface RhythmStepProps {
    split: TrainingSplit;
    /** False while it only lies beside the tab shown. */
    isInFront: boolean;
    /** Whether the first day presses itself, to show that it can be pressed. */
    isNudging: boolean;
    /** Opens a training. */
    onOpen: (dayId: string) => void;
    /** Puts the first day of the rhythm on a date. */
    onStart: (date: ISODate) => void;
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

/**
 * The view "Ablauf" of a plan in a rhythm: its days one after the other with the rests between them, when it begins, and the two
 * weeks that follow. A day's number is a key that opens the choice of its trainings and its rest, a tap on a training opens that,
 * the grip moves it.
 * @param props - Component props, see {@link RhythmStepProps}
 * @returns The page
 */
const RhythmStep = ({ split, isInFront, isNudging, onOpen, onStart, onMove, onRest, onShare, onNew, onDone, onDragging }: RhythmStepProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const date = useToday();
    const screen = useWindowDimensions();
    const [width, setWidth] = useState(screen.width);
    const { open, openAt, rename, close, view } = useDayChoice<string>(isInFront);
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
    const { nodes, height: railHeight } = railNodes(rows, today);
    const height = choiceHeight(shown.days.length, true);
    const opened = nodes.find(node => node.kind === 'day' && node.lead.id === open?.id);
    const group = rows.find(row => row.lead.id === open?.id)?.group ?? [];
    const openLead = (leadId: string): void => {
        const node = nodes.find(({ kind, lead }) => kind === 'day' && lead.id === leadId);
        if (node) openAt(leadId, node.y - DAY_KEY_HEIGHT / 2, height);
    };
    const toggle = (leadId: string, dayId: string): void => {
        // Without its first training the day goes by the name of the next one.
        const next = dayId === leadId ? group[1] : undefined;
        if (next) rename(next.id);
        onShare(leadId, dayId, !group.some(({ id }) => id === dayId));
    };

    const renderRow = ({ day, lead, number, isLast }: RhythmRow, index: number): ReactElement => {
        const isLead = day.id === lead.id;
        const isTodays = today?.day.id === lead.id && today.rest === 0;
        const rest = lead.restAfter ?? 0;
        return (
            <Animated.View key={day.id} onLayout={drag.rowLayout(index)} style={[styles.item, drag.rowMotion(index), drag.draggedIndex === index ? styles.pickedUp : null]}>
                <Dimmable isDimmed={open !== null}>
                    <View style={[styles.row, { height: isLead ? ROW_HEIGHTS.lead : ROW_HEIGHTS.also }]}>
                        <Pressable
                            style={styles.name}
                            onPress={() => onOpen(day.id)}
                            onLongPress={() => drag.start(index)}
                            onPressIn={drag.pressIn}
                            onPressOut={drag.release}
                            delayLongPress={DRAG_LONG_PRESS_MS}
                            accessibilityRole="button"
                            accessibilityLabel={`${t('dayNumber', { number })}: ${day.name}${isTodays ? `, ${t('today')}` : ''}`}
                            testID={`rhythm-${index + 1}`}
                        >
                            <TrainingLink day={day} isToday={isLead && isTodays} />
                        </Pressable>
                        <DragGrip label={t('move', { name: day.name })} upLabel={t('moveUp')} downLabel={t('moveDown')} onPickUp={() => drag.start(index)} onRelease={drag.release} onMove={by => move(index, index + by)} testID={`rhythm-${index + 1}-grip`} />
                    </View>
                    {isLast && rest > 0 ? (
                        <Pressable style={styles.rest} onPress={() => openLead(lead.id)} tabIndex={-1} accessible={false} testID={`rhythm-rest-${number}`}>
                            <Text selectable={false} style={styles.restText}>{t('restDays', { count: rest })}</Text>
                        </Pressable>
                    ) : null}
                </Dimmable>
            </Animated.View>
        );
    };

    return (
        <StepPage canScroll={!isDragging} footer={<FlowFooter onNew={() => onNew(null)} onDone={onDone} />} view={view} testID="plan-flow">
            <View style={[styles.page, open && opened ? { minHeight: opened.y - DAY_KEY_HEIGHT / 2 - open.offset + height } : null]} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
                {open ? <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} testID="day-choice-close" /> : null}
                {rows.length === 0 ? <Text style={styles.empty}>{t('noDays')}</Text> : null}
                <View pointerEvents={open ? 'none' : 'auto'} {...drag.panHandlers}>{rows.map(renderRow)}</View>
                {/* Above the rows, which reach under it. */}
                <RhythmRail nodes={nodes} height={railHeight} openId={open?.id ?? null} isNudging={isNudging} onPress={node => openLead(node.lead.id)} />
                {rows.length > 0 ? <Dimmable isDimmed={open !== null} pointerEvents={open ? 'none' : 'auto'}><RhythmStart split={shown} today={date} onStart={onStart} /></Dimmable> : null}
                {open && opened ? (
                    <DayChoice
                        // The same choice while its day only goes by another name.
                        key={`day-${opened.number}`}
                        x={STEP_PADDING}
                        y={opened.y - DAY_KEY_HEIGHT / 2}
                        label={String(opened.number)}
                        name={t('dayNumber', { number: opened.number })}
                        isToday={opened.isToday}
                        keyTestID={`rhythm-day-${opened.number}`}
                        width={width}
                        offset={open.offset}
                        days={shown.days}
                        chosen={group.map(({ id }) => id)}
                        canBeEmpty={false}
                        onToggle={dayId => toggle(opened.lead.id, dayId)}
                        onNew={() => onNew(opened.lead.id)}
                        rest={{ count: opened.lead.restAfter ?? 0, onChange: by => onRest(opened.lead.id, by) }}
                        onClose={close}
                    />
                ) : null}
            </View>
        </StepPage>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Down to the footer, so that a tap anywhere closes the choice.
    page: { flexGrow: 1 },
    item: { marginLeft: RAIL_WIDTH, paddingRight: 9, backgroundColor: colors.surface },
    pickedUp: { borderRadius: 16, backgroundColor: colors.surfaceLight },
    row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    name: { flex: 1, height: '100%', flexDirection: 'row', alignItems: 'center', userSelect: 'none' },
    rest: { height: ROW_HEIGHTS.rest, justifyContent: 'center' },
    restText: { ...TEXT.button, fontFamily: TEXT.secondary.fontFamily, color: colors.textMuted },
    empty: { ...TEXT.secondary, color: colors.textSecondary, textAlign: 'center', padding: 32 },
});

export default RhythmStep;
