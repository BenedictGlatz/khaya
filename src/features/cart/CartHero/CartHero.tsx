/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { CARD_RADIUS, MIN_TOUCH_TARGET, PAGE_PADDING, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { formatEuro } from '@core/utils/money';
import { useTranslations } from '@i18n/useTranslations';
import { ShareIcon } from '../CartIcons';
import { BackIcon } from '@shared/icons';
import strings from './CartHero.i18n';

// The bar of what is in the cart, and its unfilled rest on the accent.
const BAR_HEIGHT = 10;
const BAR_TRACK = 'rgba(0, 0, 0, 0.16)';
// Room between the top of the hero (below the status bar) and the title.
const HERO_TOP_PADDING = 16;
const HERO_RADIUS = CARD_RADIUS + 8;
// How far the accent reaches above the hero, for the bounce when the list is pulled down.
const OVERSCROLL_ROOM = 400;

/** Props of {@link CartHero}. */
export interface CartHeroProps {
    /** Goes back to the pantry. */
    onBack: () => void;
    /** The planned range, e.g. `19.12. – 25.12.`; empty before the first load. */
    dateRange: string;
    /** What everything left to buy costs. */
    totalCost: number;
    /** Items with packages to buy. */
    itemCount: number;
    /** Of those, the ones ticked as in the cart. */
    checkedCount: number;
    /** Shares the list; left out while there is nothing to buy. */
    onShare?: () => void;
    /** Room above the title: the hero runs up under the status bar. */
    topInset?: number;
}

/**
 * The top of the shopping list (#243), on the accent: the way back, the title and a share
 * button, the days it is for, what everything costs, and a bar of how much of
 * it is in the cart already.
 * @param props - Component props, see {@link CartHeroProps}
 * @returns The card
 */
const CartHero = ({ onBack, dateRange, totalCost, itemCount, checkedCount, onShare, topInset = 0 }: CartHeroProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const share = itemCount > 0 ? checkedCount / itemCount : 0;

    return (
        <View style={[styles.hero, { paddingTop: HERO_TOP_PADDING + topInset }]} testID="cart-hero">
            {/* The accent reaches on above the hero, so pulling the list down past its top shows no dark gap. */}
            <View style={styles.overscroll} pointerEvents="none" />
            <View style={styles.header}>
                <TouchableOpacity style={styles.roundButton} onPress={onBack} accessibilityRole="button" accessibilityLabel={t('back')} testID="cart-back">
                    <BackIcon color={colors.onPrimary} />
                </TouchableOpacity>
                <Text style={styles.title} accessibilityRole="header">{t('title')}</Text>
                {onShare ? (
                    <TouchableOpacity style={styles.roundButton} onPress={onShare} accessibilityRole="button" accessibilityLabel={t('share')} testID="cart-share">
                        <ShareIcon color={colors.onPrimary} />
                    </TouchableOpacity>
                ) : null}
            </View>
            {dateRange ? <Text style={styles.dates}>{t('forDates', { range: dateRange })}</Text> : null}
            {itemCount > 0 ? (
                <>
                    <View style={styles.totalRow}>
                        <Text style={styles.total} testID="cart-total">{formatEuro(totalCost, language)}</Text>
                        <Text style={styles.items}>{t('items', { count: itemCount })}</Text>
                    </View>
                    <View style={styles.progressRow}>
                        <View style={styles.track}>
                            <View style={[styles.fill, { width: `${Math.round(share * 100)}%` }]} />
                        </View>
                        <Text style={styles.progressText} testID="cart-progress">{t('inCart', { checked: checkedCount, total: itemCount })}</Text>
                    </View>
                </>
            ) : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Runs edge to edge from the very top; only its bottom corners are round.
    hero: {
        marginHorizontal: -PAGE_PADDING,
        borderBottomLeftRadius: HERO_RADIUS,
        borderBottomRightRadius: HERO_RADIUS,
        backgroundColor: colors.primary,
        paddingHorizontal: PAGE_PADDING,
        paddingBottom: 22,
    },
    overscroll: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: '100%',
        height: OVERSCROLL_ROOM,
        backgroundColor: colors.primary,
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    title: { ...TEXT.pageTitle, flex: 1, fontSize: 28, color: colors.onPrimary },
    roundButton: {
        width: MIN_TOUCH_TARGET,
        height: MIN_TOUCH_TARGET,
        borderRadius: MIN_TOUCH_TARGET / 2,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.onPrimary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dates: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 15,
        marginTop: 10,
        color: colors.onPrimary,
    },
    totalRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        flexWrap: 'wrap',
        columnGap: 10,
    },
    total: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 42,
        lineHeight: 48,
        color: colors.onPrimary,
    },
    items: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 16,
        color: colors.onPrimary,
    },
    progressRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginTop: 8,
    },
    track: {
        flex: 1,
        height: BAR_HEIGHT,
        borderRadius: BAR_HEIGHT / 2,
        backgroundColor: BAR_TRACK,
        overflow: 'hidden',
    },
    fill: {
        height: '100%',
        borderRadius: BAR_HEIGHT / 2,
        backgroundColor: colors.onPrimary,
    },
    progressText: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 15,
        color: colors.onPrimary,
    },
});

export default CartHero;
