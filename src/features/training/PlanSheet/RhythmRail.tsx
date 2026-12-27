/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { FONT_FAMILY } from '@theme/typography';
import type { RailNode } from './rhythmRows';
import strings from './PlanSheet.i18n';

/** How wide the line with its numbers is, left of the names. */
export const RAIL_WIDTH = 86;

const LINE_X = 52;
const LOOP_X = 16;
const LINE_WIDTH = 4;
// Between a sign and the line.
const GAP = 3;
const RADIUS = { day: 18, also: 5, rest: 11 } as const;
const LOOP_RADIUS = 16;
const MOON_SIZE = 20;
const MOON = 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z';

/** Props of {@link RhythmRail}. */
export interface RhythmRailProps {
    /** What stands along the line, from the top. */
    nodes: readonly RailNode[];
    height: number;
    /** Makes a day today's, by its number. */
    onToday: (number: number) => void;
}

/**
 * The line along a rhythm: a number for each day, a dot for another training of the same day, a moon for a rest, and the way back
 * from the last to the first. A tap on a number makes that day today's.
 * @param props - Component props, see {@link RhythmRailProps}
 * @returns The drawing
 */
const RhythmRail = ({ nodes, height, onToday }: RhythmRailProps): ReactElement | null => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (!first || !last) return null;

    const lines = nodes.slice(1).map((node, index) => {
        const above = nodes[index] ?? first;
        return `M${LINE_X} ${above.y + RADIUS[above.kind] + GAP}V${node.y - RADIUS[node.kind] - GAP}`;
    }).join('');
    // Out of the last sign to the left, up beside the line, and into the first with an arrow.
    const start = LINE_X - RADIUS.day - GAP - 1;
    const bottom = last.y + (last.kind === 'rest' ? 14 : 0);
    const end = last.kind === 'rest' ? LINE_X - 6 : last.kind === 'also' ? LINE_X - RADIUS.also - GAP : start;
    const loop = `M${end} ${bottom - (last.kind === 'rest' ? 2 : 0)}Q${end - 5} ${bottom} ${LOOP_X + LOOP_RADIUS} ${bottom}Q${LOOP_X} ${bottom} ${LOOP_X} ${bottom - LOOP_RADIUS}`
        + `V${first.y + LOOP_RADIUS}Q${LOOP_X} ${first.y + 2} ${start - 6} ${first.y}M${start - 8} ${first.y - 8}L${start} ${first.y}L${start - 8} ${first.y + 8}`;
    // One day alone comes round every day: nothing to go back to.
    const hasLoop = nodes.length > 1;

    return (
        <View style={[styles.rail, { height }]} pointerEvents="box-none">
            <Svg width={RAIL_WIDTH} height={height} style={[StyleSheet.absoluteFill, styles.drawing]} aria-hidden>
                <Path d={lines + (hasLoop ? loop : '')} fill="none" stroke={colors.edge} strokeWidth={LINE_WIDTH} strokeLinejoin="round" />
                {nodes.map(node => {
                    if (node.kind === 'also') return <Circle key={node.y} cx={LINE_X} cy={node.y} r={RADIUS.also} fill={colors.textSecondary} />;
                    if (node.kind === 'day') return null;
                    const scale = MOON_SIZE / 24;
                    return <Path key={node.y} d={MOON} fill="none" stroke={node.isToday ? colors.primaryText : colors.textSecondary} strokeWidth={2.4} strokeLinejoin="round" transform={`translate(${LINE_X - MOON_SIZE / 2} ${node.y - MOON_SIZE / 2}) scale(${scale})`} />;
                })}
            </Svg>
            {nodes.map(node => (node.kind === 'day' ? (
                <Pressable
                    key={node.y}
                    style={[styles.touch, { top: node.y - MIN_TOUCH_TARGET / 2 }]}
                    onPress={withTapFeedback(() => onToday(node.number ?? 0))}
                    disabled={node.isToday}
                    accessibilityRole="button"
                    accessibilityLabel={node.isToday ? t('dayIsToday', { number: node.number }) : t('makeDayToday', { number: node.number })}
                    testID={`rhythm-day-${node.number}`}
                >
                    <View style={[styles.day, node.isToday ? styles.dayToday : null]}>
                        <Text selectable={false} style={[styles.number, node.isToday ? styles.numberToday : null]}>{node.number}</Text>
                    </View>
                    {node.isToday ? null : <HapticTap />}
                </Pressable>
            ) : null))}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    rail: { position: 'absolute', left: 0, width: RAIL_WIDTH },
    drawing: { pointerEvents: 'none' },
    touch: { position: 'absolute', left: LINE_X - MIN_TOUCH_TARGET / 2, width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET, alignItems: 'center', justifyContent: 'center' },
    day: {
        width: 2 * RADIUS.day, height: 2 * RADIUS.day, borderRadius: RADIUS.day,
        alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceLight, borderWidth: SMALL_EDGE_WIDTH, borderColor: colors.edge,
    },
    dayToday: { backgroundColor: colors.primary, borderColor: colors.primary },
    number: { fontFamily: FONT_FAMILY.display600, fontSize: 17, color: colors.text },
    numberToday: { color: colors.onPrimary },
});

export default RhythmRail;
