/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useRef } from 'react';
import type { MutableRefObject, ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { HomeCardGroup } from '@core/utils/homeCards';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { CARD_RADIUS, PAGE_PADDING, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import strings from './CardDropZone.i18n';

const ZONE_HEIGHT = 84;
const EDGE_GAP = 8;

/** Where the drop area is in the window. */
export interface DropArea {
    top: number;
    bottom: number;
}

/** Props of {@link CardDropZone}. */
export interface CardDropZoneProps {
    /** The group a card dropped here goes to. */
    group: HomeCardGroup;
    /** Whether the held card is over it now. */
    isOver: boolean;
    /** Filled in with where the area is, for whoever follows the finger. */
    area: MutableRefObject<DropArea | null>;
}

/**
 * Where to drop a card of Start to make it active or passive (#565). It lies still over the settings however far the list
 * is scrolled: the one for active at the top, where that group is, the one for passive at the bottom.
 * @param props - Component props, see {@link CardDropZoneProps}
 * @returns The area
 */
const CardDropZone = ({ group, isOver, area }: CardDropZoneProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const zone = useRef<View>(null);
    const measure = (): void => {
        zone.current?.measureInWindow((_x, y, _width, height) => {
            area.current = { top: y, bottom: y + height };
        });
    };
    return (
        <View
            ref={zone}
            onLayout={measure}
            style={[styles.zone, group === 'active' ? styles.atTop : styles.atBottom, isOver ? styles.over : null]}
            pointerEvents="none"
            testID={`card-drop-${group}`}
        >
            <Text style={[styles.text, isOver ? styles.textOver : null]}>{t(group)}</Text>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    zone: {
        position: 'absolute',
        left: PAGE_PADDING,
        right: PAGE_PADDING,
        height: ZONE_HEIGHT,
        borderRadius: CARD_RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.textMuted,
        backgroundColor: colors.surfaceLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    atTop: {
        top: EDGE_GAP,
    },
    atBottom: {
        bottom: EDGE_GAP,
    },
    over: {
        borderColor: colors.primary,
        backgroundColor: colors.primary,
    },
    text: {
        ...TEXT.listItem,
        color: colors.text,
    },
    textOver: {
        color: colors.onPrimary,
    },
});

export default CardDropZone;
