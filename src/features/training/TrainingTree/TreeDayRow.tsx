/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { LayoutChangeEvent, TextStyle } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { ROW_HEIGHT } from './treeShapes';
import type { RollingLabel } from './treeMotion';

// Names are always set in the big size and drawn smaller, so that they can grow without a jump.
const NAME_SIZE = 21;
const NAME_LINE = 26;
const SMALL_SCALE = 17 / NAME_SIZE;
const LEAST_SCALE = 14 / NAME_SIZE;
const WIDEST_NAME = 1200;
const LABEL_ROOM = 90;
const DETAIL_LINE = 19;
// How far the name goes up while today's branch grows, whose leaf reaches under it: a little, or enough for a line between them.
const RISE = 14;
const DETAIL_RISE = 23;

/** Props of {@link TreeDayRow}. */
export interface TreeDayRowProps {
    name: string;
    /** Its place from the top of the card. */
    top: number;
    /** 0 small and thin, 1 big and bold, as today's names are. */
    emphasis: number;
    /** In the quieter colour while it is small, for rest days and yesterday. */
    isQuiet: boolean;
    /** How far today's branch has grown, 0 to 1: the name makes room for it. */
    grown?: number;
    /** A line under the name: what went better in today's training. The figure is kept whole when there is little room. */
    detail?: { text: string; figure: string; opacity: number };
    /** What stands on the right: a word, or the play button. */
    label: string | null;
    button?: ReactNode;
    /** The label it had before, and where the two are, while the day changes. */
    rolling?: { before: string | null; at: RollingLabel };
    opacity?: number;
    /** Opens the training; a rest day has nothing to open. */
    onPress?: () => void;
    accessibilityLabel: string;
}

/**
 * One row of the tree: a name on the left, a word or a button on the right.
 * @param props - Component props, see {@link TreeDayRowProps}
 * @returns The row
 */
const TreeDayRow = ({ name, top, emphasis, isQuiet, grown = 0, detail, label, button, rolling, opacity = 1, onPress, accessibilityLabel }: TreeDayRowProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    // The two weights of the font differ in width. Each is stretched by that little, so that both always cover each
    // other and the word seems to put on weight while it grows.
    const [widths, setWidths] = useState({ row: 0, thin: 0, bold: 0 });
    const measure = (key: keyof typeof widths) => ({ nativeEvent }: LayoutChangeEvent): void => {
        const { width } = nativeEvent.layout;
        setWidths(before => {
            // Once a name is cut off, its layout no longer tells how long it is.
            const isCutOff = key !== 'row' && before.row > 0 && before[key] > before.row / LEAST_SCALE;
            return isCutOff || before[key] === width ? before : { ...before, [key]: width };
        });
    };
    // A name too long for the row is drawn smaller, but stays legible: what is still too long then is cut off.
    const longest = widths.row > 0 ? widths.row / LEAST_SCALE : WIDEST_NAME;
    const fitting = (width: number, scale: number): number => (width > 0 && widths.row > 0 ? Math.min(scale, widths.row / Math.min(width, longest)) : scale);
    const [small, big] = [fitting(widths.thin, SMALL_SCALE), fitting(widths.bold, 1)];
    const scale = small + (big - small) * emphasis;
    const isGrowing = emphasis > 0 && emphasis < 1 && widths.thin > 0 && widths.bold > 0;
    const thin = Math.min(widths.thin, longest) * small;
    const width = thin + (Math.min(widths.bold, longest) * big - thin) * emphasis;
    const layer = (own: number): TextStyle => ({
        transform: [{ scaleX: isGrowing ? width / Math.min(own, longest) : scale }, { scaleY: scale }],
        transformOrigin: '0% 50%',
        ...(own > longest ? { width: longest } : {}),
    });

    const above = { transform: [{ translateY: -grown * (detail ? DETAIL_RISE : RISE) }] };

    const word = (text: string, at?: { y: number; opacity: number }, isLeaving = false): ReactElement => (
        <Text numberOfLines={1} style={[styles.label, isLeaving ? styles.leaving : null, at ? { opacity: at.opacity, transform: [{ translateY: at.y }] } : null]}>{text}</Text>
    );
    // A row that opens nothing is no button that is switched off: a browser would count the play button in it as off too.
    const Row = onPress ? Pressable : View;
    return (
        <Row
            style={[styles.row, { top, opacity }]}
            onPress={onPress}
            // With a play button in it the row is no element of its own, or a screen reader could not reach the button.
            accessible={!button}
            accessibilityRole={onPress && !button ? 'button' : undefined}
            accessibilityLabel={button ? undefined : accessibilityLabel}
        >
            <View style={[styles.name, above]} onLayout={measure('row')}>
                <View style={styles.words}>
                    {emphasis < 1 ? <Text numberOfLines={1} onLayout={measure('thin')} style={[styles.word, styles.thin, isQuiet ? styles.quiet : null, layer(widths.thin)]}>{name}</Text> : null}
                    {emphasis > 0 ? <Text numberOfLines={1} onLayout={measure('bold')} style={[styles.word, styles.bold, { opacity: emphasis }, layer(widths.bold)]}>{name}</Text> : null}
                </View>
            </View>
            {rolling ? (
                // The new label keeps its room from the start, so that a long name does not change its size at the end.
                <View style={button ? styles.rollOverButton : above}>
                    {label ? word(label, rolling.at.after) : null}
                    {rolling.before ? word(rolling.before, rolling.at.before, true) : null}
                </View>
            ) : null}
            {button ?? (label && !rolling ? <View style={above}>{word(label)}</View> : null)}
            {detail ? (
                <View style={[styles.detail, { opacity: detail.opacity }]} testID="tree-gain">
                    <Text numberOfLines={1} style={[styles.detailText, styles.detailName]}>{detail.text}</Text>
                    <Text style={styles.detailText}>{detail.figure}</Text>
                </View>
            ) : null}
        </Row>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: { position: 'absolute', left: 110, right: 14, height: ROW_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 8 },
    name: { flex: 1, height: NAME_LINE, minWidth: 0 },
    detail: { position: 'absolute', left: 0, right: 0, top: ROW_HEIGHT / 2 - DETAIL_RISE + NAME_LINE / 2 - 2, height: DETAIL_LINE, flexDirection: 'row', gap: 4 },
    detailText: { fontFamily: TEXT.link.fontFamily, fontSize: 14, lineHeight: DETAIL_LINE, color: colors.primaryText },
    detailName: { flexShrink: 1 },
    // Wider than any name, so that a word is as wide as its text and can be measured.
    words: { position: 'absolute', left: 0, top: 0, width: WIDEST_NAME, height: NAME_LINE },
    word: { position: 'absolute', left: 0, top: 0, fontSize: NAME_SIZE, lineHeight: NAME_LINE, color: colors.text },
    quiet: { color: colors.textSecondary },
    thin: { fontFamily: FONT_FAMILY.display500 },
    bold: { fontFamily: FONT_FAMILY.display700 },
    label: { ...TEXT.link, fontSize: 14, color: colors.textMuted },
    leaving: { position: 'absolute', right: 0, top: 0, width: LABEL_ROOM, textAlign: 'right' },
    // The play button comes where the label goes.
    rollOverButton: { position: 'absolute', right: 0, height: TEXT.link.lineHeight, width: LABEL_ROOM },
});

export default TreeDayRow;
