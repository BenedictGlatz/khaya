import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { useHeroColor } from '@features/cart/useHeroColor';

/** Props of {@link CartStatusStrip}. */
export interface CartStatusStripProps {
    /** The status bar's height. */
    height: number;
}

/**
 * The strip under the status bar in the header's colour, so the list scrolls
 * under it without showing through. Its own small part, so that only it and
 * the header draw again while a swipe blends their colour.
 * @param props - Component props, see {@link CartStatusStripProps}
 * @returns The strip
 */
const CartStatusStrip = ({ height }: CartStatusStripProps): ReactElement => {
    const color = useHeroColor();
    return <View pointerEvents="none" testID="cart-status-strip" style={[styles.strip, { height, backgroundColor: color }]} />;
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
