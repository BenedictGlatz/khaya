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
const MINIMUM_OVERHANG = 4;

/** Props of {@link SetsRow}. */
export interface SetsRowProps {
    name: string;
    /** A word after the name, such as "Weak". */
    mark?: string;
    count: SetCount;
    /** The best range, framed on the bar; left out for an optional muscle. */
    range?: SetRange;
    /** The sets a full bar stands for. */
    scale: number;
    /** The sets that keep the muscle, a line across the bar; left out for an optional muscle. */
    minimum?: number;
    /** A word after the name when the sets are below the minimum. */
    warning?: string;
    open: boolean;
    onToggle: () => void;
    /** What the open row shows below its bar; without it the row does not open. */
    children?: ReactNode;
    testID: string;
}

/**
 * A muscle's or a group's weekly sets: name, count and a bar, the drop sets in a paler piece at its end,
 * a line at the minimum and a frame around the best range.
 * A tap opens it.
 * @param props - Component props, see {@link SetsRowProps}
 * @returns The row
 */
const SetsRow = ({ name, mark, count, range, scale, minimum, warning, open, onToggle, children, testID }: SetsRowProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const words = useTrainingWords();
    const canOpen = Boolean(children);
    const share = (sets: number): `${number}%` => `${(sets / scale) * 100}%`;

    return (
        <View>
            <Pressable
                style={styles.row}
                onPress={onToggle}
                disabled={!canOpen}
                accessibilityRole={canOpen ? 'button' : 'text'}
                accessibilityLabel={[`${name}: ${words.shortSets(count)}`, mark, warning].filter(Boolean).join(', ')}
                accessibilityState={canOpen ? { expanded: open } : undefined}
                testID={testID}
            >
                <View style={styles.line}>
                    <Text style={styles.text}>{name}</Text>
                    {canOpen ? <View style={open ? styles.arrowOpen : null}><ChevronRightIcon color={colors.textMuted} size={14} /></View> : null}
                    {mark ? <Text style={styles.mark} testID={`${testID}-mark`}>{mark}</Text> : null}
                    {warning ? <Text style={styles.warning} testID={`${testID}-warning`}>{warning}</Text> : null}
                    <Text style={[styles.text, styles.count, warning ? styles.countLow : null]} testID={`${testID}-count`}>{words.shortSets(count)}</Text>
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
                    {minimum === undefined ? null : (
                        <View pointerEvents="none" style={[styles.minimum, { left: share(minimum) }]} testID={`${testID}-minimum`} />
                    )}
                </View>
            </Pressable>
            {open && canOpen ? <View style={styles.inside}>{children}</View> : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: { minHeight: MIN_TOUCH_TARGET, justifyContent: 'center', gap: 6, paddingVertical: 4 },
    line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    text: { ...TEXT.link, color: colors.text },
    mark: { ...TEXT.label, color: colors.primaryText },
    warning: { ...TEXT.label, color: colors.warningText },
    count: { marginLeft: 'auto' },
    countLow: { color: colors.warningText },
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
    minimum: {
        position: 'absolute',
        top: -MINIMUM_OVERHANG,
        bottom: -MINIMUM_OVERHANG,
        width: 2,
        marginLeft: -1,
        borderRadius: 1,
        backgroundColor: colors.warningText,
    },
    inside: { gap: 12, paddingLeft: 14, paddingTop: 8, paddingBottom: 12 },
});

export default SetsRow;
