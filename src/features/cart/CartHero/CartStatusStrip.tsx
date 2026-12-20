import React from 'react';
import type { ReactElement } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { useHeroColor } from '@features/cart/useHeroColor';

/** Props of {@link CartStatusStrip}. */
export interface CartStatusStripProps {
    /** The status bar's height. */
    height: number;
}

/**
 * The strip under the status bar in the header's colour, so the list scrolls
 * under it without showing through. Its colour follows a swipe as the header's does.
 * @param props - Component props, see {@link CartStatusStripProps}
 * @returns The strip
 */
const CartStatusStrip = ({ height }: CartStatusStripProps): ReactElement => {
    const color = useHeroColor();
    return <Animated.View pointerEvents="none" testID="cart-status-strip" style={[styles.strip, { height, backgroundColor: color }]} />;
};

const styles = StyleSheet.create({
    strip: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
    },
});

export default CartStatusStrip;
