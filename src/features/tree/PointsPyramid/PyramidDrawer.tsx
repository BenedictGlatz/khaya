import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, TSpan, Text as SvgText } from 'react-native-svg';
import type { PyramidColors } from '@theme/pyramidColors';
import { FONT_FAMILY } from '@theme/typography';
import { halfAt, piecePath } from './cone';
import FilledPiece from './FilledPiece';
import { DRAWER, SAG_ROOM } from './pyramidLayout';
import type { DrawerLayout } from './pyramidLayout';
import { WORD_SIZE, Word } from './PyramidWords';

const WORDS_INSET = 14;
const BASELINE = 23.5;
const NOTE_GAP = 9;

/** A row of a drawer, in words. */
export interface DrawerRow {
    key: string;
    name: string;
    /** What lies behind it, beside the name: 4,200 of 9,000. */
    note?: string;
    /** On the right: 7 of 15. */
    value: string;
    /** How much of it is filled, 0 to 1. */
    share: number;
}

/** Props of {@link PyramidDrawer}. */
export interface PyramidDrawerProps {
    layout: DrawerLayout;
    /** The width of the sheet. */
    width: number;
    rows: readonly DrawerRow[];
    /** The tone of what was reached. */
    fill: string;
    palette: PyramidColors;
    textColor: string;
}

/**
 * What a layer of the pyramid consists of: a tray that goes on from the layer's flanks, with a row for each part.
 * @param props - Component props, see {@link PyramidDrawerProps}
 * @returns The drawer; its own top lies behind the layer
 */
const PyramidDrawer = ({ layout, width, rows, fill, palette, textColor }: PyramidDrawerProps): ReactElement => {
    const { tray, rows: tube, trayTop, trayBottom, rowsTop } = layout;
    const top = Math.min(0, trayTop);
    const height = layout.height - top + SAG_ROOM;
    const left = (width - 2 * tube.centre) / 2;
    const rowHalf = halfAt(tube, 0);
    return (
        <View style={{ width, height }}>
            <View style={StyleSheet.absoluteFill} aria-hidden>
                <Svg width={width} height={height} viewBox={`${-left} ${top} ${width} ${height}`}>
                    <Path d={piecePath(tray, trayTop, trayBottom, { radius: DRAWER.trayRadius })} fill={palette.rest[3]} />
                    {rows.map(({ key, name, note, value, share }, index) => {
                        const y = rowsTop + index * DRAWER.rowStep;
                        const words = (color: string): ReactElement => (
                            <>
                                <SvgText x={tube.centre - rowHalf + WORDS_INSET} y={y + BASELINE} fontSize={WORD_SIZE.block} fontFamily={FONT_FAMILY.body800} fill={color}>
                                    {name}
                                    {note ? <TSpan dx={NOTE_GAP} fontSize={WORD_SIZE.blockNote} fontFamily={FONT_FAMILY.body700}>{note}</TSpan> : null}
                                </SvgText>
                                <Word x={tube.centre + rowHalf - WORDS_INSET} y={y + BASELINE} size={WORD_SIZE.value} font={FONT_FAMILY.body700} color={color} anchor="end">{value}</Word>
                            </>
                        );
                        return (
                            <FilledPiece
                                key={key} cone={tube} path={piecePath(tube, y, y + DRAWER.rowHeight, { radius: DRAWER.rowRadius })} upper={y} lower={y + DRAWER.rowHeight}
                                share={share} fill={fill} rest={palette.rowRest} onFill={palette.onFill} onRest={textColor} lipOpacity={0} words={words}
                            />
                        );
                    })}
                </Svg>
            </View>
            {/* The drawing is hidden from screen readers; over each row lies what it says. */}
            {rows.map(({ key, name, note, value }, index) => (
                <View
                    key={key} accessible role="img" accessibilityLabel={[name, note, value].filter(Boolean).join(', ')} testID={`pyramid-row-${key}`}
                    style={[styles.row, { top: rowsTop - top + index * DRAWER.rowStep, left: width / 2 - rowHalf, width: 2 * rowHalf }]}
                />
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    row: { position: 'absolute', height: DRAWER.rowHeight },
});

export default PyramidDrawer;
