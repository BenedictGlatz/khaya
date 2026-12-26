import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';

/** Props of {@link CartStatusStrip}. */
export interface CartStatusStripProps {
    /** The status bar's height. */
    height: number;
}

/**
 * The strip under the status bar in the header's colour, so the list scrolls
 * under it without showing through.
 * @param props - Component props, see {@link CartStatusStripProps}
 * @returns The strip
 */
const CartStatusStrip = ({ height }: CartStatusStripProps): ReactElement => {
    const { colors } = useTheme();
    return <View pointerEvents="none" testID="cart-status-strip" style={[styles.strip, { height, backgroundColor: colors.primary }]} />;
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
