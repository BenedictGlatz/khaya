/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useContext, useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { useTranslations } from '@i18n/useTranslations';
import BottomSheet from '@shared/BottomSheet';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { darkPyramid, lightPyramid } from '@theme/pyramidColors';
import { MIN_TOUCH_TARGET, PAGE_PADDING } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import HeaderFade from './HeaderFade';
import strings from './PointsPyramid.i18n';
import PyramidFoundation from './PyramidFoundation';
import PyramidLayer from './PyramidLayer';
import PyramidTip from './PyramidTip';
import { LAYER_KEYS } from './pyramidDay';
import type { LayerKey, PyramidDay } from './pyramidDay';
import { pyramidLayout } from './pyramidLayout';
import { bonusWords, drawerRows, foundationBlocks, lossText, pointsText } from './pyramidWords';

// The glow lies behind the header, so the pyramid begins a little above its lower edge.
const PYRAMID_RISE = -8;
const PYRAMID_RISE_UNDER_NOTE = -4;
// From here on something lies behind the header.
const SCROLLED_FROM = 6;
const TITLE_LINE = 32;
// The button over the grip, for who cannot swipe; it ends above the title.
const CLOSE_TOP = -22;
const CLOSE_WIDTH = 120;

/** Props of {@link PointsPyramid}. */
export interface PointsPyramidProps {
    visible: boolean;
    /** What it shows; it opens once that is known. */
    day: PyramidDay | null;
    onClose: () => void;
}

/**
 * The sheet "Your points today" (#623, design A): a pyramid with the bonus at its tip, the points in its layers, and the foundation
 * in the ground. A tap on a layer opens what it consists of.
 * @param props - Component props, see {@link PointsPyramidProps}
 * @returns The sheet
 */
const PointsPyramid = ({ visible, day, onClose }: PointsPyramidProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const { width } = useWindowDimensions();
    // Read through the context, which is null outside a SafeAreaProvider (tests).
    const bottomInset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
    const [open, setOpen] = useState<LayerKey | null>(null);
    const [isScrolled, setIsScrolled] = useState(false);
    const isShown = visible && day !== null;
    // It opens closed each time.
    const [wasShown, setWasShown] = useState(isShown);
    if (isShown !== wasShown) {
        setWasShown(isShown);
        if (isShown) {
            setOpen(null);
            setIsScrolled(false);
        }
    }

    const content = (shown: PyramidDay): ReactElement => {
        const palette = isDarkMode ? darkPyramid : lightPyramid;
        const { cone, layers, foundationY } = pyramidLayout(width, shown.layers.map(({ key }) => key));
        const note = lossText(t, language, shown);
        const bonus = bonusWords(t, shown);
        return (
            <ScrollView
                style={styles.scroll} stickyHeaderIndices={[0]} bounces={false} showsVerticalScrollIndicator={false} testID="pyramid-scroll"
                scrollEventThrottle={16} onScroll={({ nativeEvent: { contentOffset } }) => setIsScrolled(contentOffset.y > SCROLLED_FROM)}
            >
                <View style={[styles.header, isScrolled ? styles.headerOver : null]}>
                    <Pressable style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common:close')} testID="pyramid-close" />
                    <View style={styles.titleRow}>
                        <Text style={styles.title} accessibilityRole="header">{t('title')}</Text>
                        <Text style={[styles.total, note ? styles.warning : null]} accessibilityLabel={t('total', { count: shown.total })} testID="pyramid-total">{shown.total}</Text>
                    </View>
                    {note ? <Text style={styles.note} testID="pyramid-note">{note}</Text> : null}
                    {isScrolled ? <HeaderFade /> : null}
                </View>
                <View style={{ marginTop: note ? PYRAMID_RISE_UNDER_NOTE : PYRAMID_RISE }}>
                    <PyramidTip
                        width={width} cone={cone} palette={palette} textColor={colors.text} isLit={shown.bonus.hasSauna} bonus={bonus.figure} name={t('sauna')} label={bonus.label}
                    />
                    {shown.layers.map((layer, index) => {
                        const tone = LAYER_KEYS.indexOf(layer.key);
                        const place = layers[index];
                        return place ? (
                            <PyramidLayer
                                key={layer.key} width={width} cone={cone} place={place} name={t(layer.key)} value={pointsText(t, layer)} share={layer.max > 0 ? layer.points / layer.max : 0}
                                rows={drawerRows(t, language, shown, layer)} fill={(note ? palette.dry : palette.fill)[tone] ?? palette.row} rest={palette.rest[tone] ?? palette.rowRest} rowFill={note ? palette.rowDry : palette.row}
                                palette={palette} textColor={colors.text} isOpen={open === layer.key} onToggle={() => setOpen(open === layer.key ? null : layer.key)}
                            />
                        ) : null;
                    })}
                    <PyramidFoundation width={width} cone={cone} y={foundationY} blocks={foundationBlocks(t, language, shown)} palette={palette} bottomInset={bottomInset} />
                </View>
            </ScrollView>
        );
    };
    return (
        <BottomSheet visible={isShown} onClose={onClose} isFlush testID="points-pyramid">
            {day ? content(day) : null}
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    scroll: { flexShrink: 1, flexGrow: 0 },
    header: { paddingHorizontal: PAGE_PADDING, paddingTop: 12, zIndex: 1 },
    headerOver: { backgroundColor: colors.surface },
    titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
    title: { ...TEXT.cardTitle, lineHeight: TITLE_LINE, color: colors.text, flexShrink: 1 },
    total: { ...TEXT.cardNumber, lineHeight: TITLE_LINE, color: colors.primaryText },
    warning: { color: colors.warningText },
    note: { ...TEXT.secondary, fontFamily: FONT_FAMILY.body800, color: colors.warningText },
    close: { position: 'absolute', alignSelf: 'center', top: CLOSE_TOP, width: CLOSE_WIDTH, height: MIN_TOUCH_TARGET },
});

export default PointsPyramid;
