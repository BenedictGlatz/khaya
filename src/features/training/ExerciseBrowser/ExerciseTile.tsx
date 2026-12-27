/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BodyPart, SetsStatus } from '@core/training';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_RADIUS, SMALL_EDGE_WIDTH, listItemSurface } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import ExercisePicture from '../ExercisePicture';
import { isFromBehind } from '../MuscleThumb';
import type { MuscleArea } from '../MuscleThumb';
import CountBadge from './CountBadge';
import type { ExercisePlace } from './exercisePlaces';

/** Props of {@link ExerciseTile}. */
export interface ExerciseTileProps {
    place: ExercisePlace;
    name: string;
    /** How many exercises are behind it, and how many of them are in the training already. */
    count: number;
    planned: number;
    /** What the green number means, for screen readers. */
    plannedLabel: string;
    /** Colours the picture by how well its muscles are trained; `needs` are those that still need sets. */
    statusOf?: ReadonlyMap<BodyPart, SetsStatus>;
    needs?: readonly BodyPart[];
    onPress: () => void;
}

/**
 * A tile that leads to the exercises of a muscle group or a sport.
 * @param props - Component props, see {@link ExerciseTileProps}
 * @returns The tile
 */
const ExerciseTile = ({ place, name, count, planned, plannedLabel, statusOf, needs = [], onPress }: ExerciseTileProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    return (
        <Pressable
            style={[styles.tile, planned > 0 ? styles.chosen : null]}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={[name, count, ...(planned > 0 ? [plannedLabel] : [])].join(', ')}
            testID={`exercise-tile-${place}`}
        >
            <ExercisePicture place={place} shape="tile" statusOf={statusOf} isBack={needs.length > 0 && isFromBehind(place as MuscleArea, needs)} />
            {planned > 0 ? <View style={styles.badge}><CountBadge count={planned} testID={`exercise-tile-${place}-planned`} /></View> : null}
            <View style={styles.foot}>
                <Text style={styles.name} numberOfLines={1}>{name}</Text>
                <Text style={styles.count}>{count}</Text>
            </View>
        </Pressable>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    tile: { ...listItemSurface(colors, isDarkMode), flexGrow: 1, minHeight: 124, borderRadius: LIST_ITEM_RADIUS, borderWidth: SMALL_EDGE_WIDTH, borderColor: colors.edge, padding: 10, paddingBottom: 12, justifyContent: 'space-between', gap: 8 },
    chosen: { borderColor: colors.primaryText },
    badge: { position: 'absolute', right: 8, top: 8 },
    // A little wider than the picture, so that "Schultern 13" fits on the narrowest iPhone.
    foot: { flexDirection: 'row', alignItems: 'baseline', gap: 2, marginHorizontal: -6 },
    name: { ...TEXT.link, flex: 1, color: colors.text },
    count: { ...TEXT.secondary, color: colors.textSecondary },
});

export default ExerciseTile;
