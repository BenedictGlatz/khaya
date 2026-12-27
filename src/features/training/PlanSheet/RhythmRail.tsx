/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { DAY_KEY_HEIGHT, DAY_KEY_RADIUS, DAY_KEY_WIDTH, DayKey, Dimmable } from '../DayChoice';
import { IntroTarget } from '../PlanIntro';
import { STEP_PADDING } from './StepPage';
import type { RailNode } from './rhythmRows';
import strings from './PlanSheet.i18n';

/** How wide the line with its keys is, left of the names. */
export const RAIL_WIDTH = STEP_PADDING + DAY_KEY_WIDTH + 14;

const LINE_WIDTH = 4;
const LINE_LEFT = STEP_PADDING + (DAY_KEY_WIDTH - LINE_WIDTH) / 2;
const RING_SIZE = 12;

/** Props of {@link RhythmRail}. */
export interface RhythmRailProps {
    /** What stands along the line, from the top. */
    nodes: readonly RailNode[];
    height: number;
    /** The first training of the day whose choice is open, which draws its key itself; the others are pale then. */
    openId: string | null;
    /** Whether the first day presses itself. */
    isNudging: boolean;
    /** Opens the choice of a day. */
    onPress: (node: RailNode) => void;
}

/**
 * The line down along a rhythm: a key with its number for each day, a ring for a rest.
 * @param props - Component props, see {@link RhythmRailProps}
 * @returns The line, to be put over the rows
 */
const RhythmRail = ({ nodes, height, openId, isNudging, onPress }: RhythmRailProps): ReactElement | null => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (!first || !last) return null;

    const renderKey = (node: RailNode): ReactElement | null => {
        if (node.lead.id === openId) return null;
        const day = t('dayNumber', { number: node.number });
        const dayKey = (
            <DayKey
                label={String(node.number)}
                isToday={node.isToday}
                isNudging={isNudging && node === first}
                onPress={() => onPress(node)}
                accessibilityLabel={t('chooseUnits', { day: node.isToday ? `${day}, ${t('today')}` : day, names: node.lead.name })}
                testID={`rhythm-day-${node.number}`}
            />
        );
        return (
            <View key={`${node.kind}-${node.number}`} style={[styles.key, { top: node.y - DAY_KEY_HEIGHT / 2 }]}>
                <Dimmable isDimmed={openId !== null}>{node === first ? <IntroTarget name="day">{dayKey}</IntroTarget> : dayKey}</Dimmable>
            </View>
        );
    };
    return (
        <View style={[styles.rail, { height }]} pointerEvents="box-none">
            <View style={[styles.line, { top: first.y, height: last.y - first.y }]} />
            {nodes.map(node => (node.kind === 'day'
                ? renderKey(node)
                : <View key={`${node.kind}-${node.number}`} style={[styles.ring, node.isToday ? styles.ringToday : null, { top: node.y - RING_SIZE / 2 }]} />))}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    rail: { position: 'absolute', left: 0, width: RAIL_WIDTH },
    line: { position: 'absolute', left: LINE_LEFT, width: LINE_WIDTH, backgroundColor: colors.edge, pointerEvents: 'none' },
    // Opaque under a pale key, or the line would shine through.
    key: { position: 'absolute', left: STEP_PADDING, borderRadius: DAY_KEY_RADIUS, backgroundColor: colors.surface },
    ring: {
        position: 'absolute', left: STEP_PADDING + (DAY_KEY_WIDTH - RING_SIZE) / 2, width: RING_SIZE, height: RING_SIZE, borderRadius: RING_SIZE / 2,
        borderWidth: 3, borderColor: colors.edge, backgroundColor: colors.surface, pointerEvents: 'none',
    },
    ringToday: { borderColor: colors.primary },
});

export default RhythmRail;
