/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { SetCount, SetRange } from '@core/training';
import { ChevronRightIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { useTrainingWords } from '../useTrainingWords';

const BAR_HEIGHT = 8;
const PIECE_GAP = 2;
// The drop sets' piece: the accent, paler than that of the sets.
const DROPS_OPACITY = 0.45;
// The frame around the best range stands out this far above and below the bar.
const RANGE_OVERHANG = 3;

/** Props of {@link SetsRow}. */
export interface SetsRowProps {
    name: string;
    /** A word after the name, such as "Weak". */
    mark?: string;
    count: SetCount;
    /** The best range, framed on the bar; left out, there is no frame. */
    range?: SetRange;
    /** The sets a full bar stands for. */
    scale: number;
    /** A muscle inside its group: smaller type. */
    small?: boolean;
    open: boolean;
    onToggle: () => void;
    /** What the open row shows below its bar. */
    children: ReactNode;
    testID: string;
}

/**
 * A muscle's or a group's weekly sets: name, count and a bar, the drop sets in a paler piece at its end.
 * A tap opens it.
 * @param props - Component props, see {@link SetsRowProps}
 * @returns The row
 */
const SetsRow = ({ name, mark, count, range, scale, small = false, open, onToggle, children, testID }: SetsRowProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const words = useTrainingWords();
    const share = (sets: number): `${number}%` => `${(sets / scale) * 100}%`;
    const textStyle = small ? styles.smallText : styles.text;

    return (
        <View>
            <Pressable
                style={styles.row}
                onPress={onToggle}
                accessibilityRole="button"
                accessibilityLabel={`${name}: ${words.shortSets(count)}`}
                accessibilityState={{ expanded: open }}
                testID={testID}
            >
                <View style={styles.line}>
                    <Text style={textStyle}>{name}</Text>
                    <View style={open ? styles.arrowOpen : null}><ChevronRightIcon color={colors.textMuted} size={14} /></View>
                    {mark ? <Text style={styles.mark} testID={`${testID}-mark`}>{mark}</Text> : null}
                    <Text style={[textStyle, styles.count]} testID={`${testID}-count`}>{words.shortSets(count)}</Text>
                </View>
                <View>
                    <View style={styles.track}>
                        <View style={[styles.piece, { flexGrow: count.sets }]} />
                        {count.drops > 0 ? <View style={[styles.piece, styles.drops, { flexGrow: count.drops }]} /> : null}
                        <View style={{ flexGrow: Math.max(0, scale - count.sets - count.drops) }} />
                    </View>
                    {range ? (
                        <View pointerEvents="none" style={[styles.range, { left: share(range.min), width: share(range.max - range.min) }]} testID={`${testID}-range`} />
                    ) : null}
                </View>
            </Pressable>
            {open ? <View style={styles.inside}>{children}</View> : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: { minHeight: MIN_TOUCH_TARGET, justifyContent: 'center', gap: 6, paddingVertical: 4 },
    line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    text: { ...TEXT.link, color: colors.text },
    smallText: { ...TEXT.secondary, color: colors.textSecondary },
    mark: { ...TEXT.label, color: colors.primaryText },
    count: { marginLeft: 'auto' },
    arrowOpen: { transform: [{ rotate: '90deg' }] },
    track: { flexDirection: 'row', gap: PIECE_GAP, height: BAR_HEIGHT, borderRadius: BAR_HEIGHT / 2, backgroundColor: colors.track, overflow: 'hidden' },
    piece: { flexBasis: 0, backgroundColor: colors.primary },
    drops: { opacity: DROPS_OPACITY },
    range: {
        position: 'absolute',
        top: -RANGE_OVERHANG,
        bottom: -RANGE_OVERHANG,
        borderWidth: 1.5,
        borderRadius: BAR_HEIGHT / 2 + RANGE_OVERHANG,
        borderColor: colors.text,
    },
    inside: { gap: 12, paddingLeft: 14, paddingTop: 8, paddingBottom: 12 },
});

export default SetsRow;
