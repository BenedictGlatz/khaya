import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';
import { useSvgId } from './useSvgId';

const HEIGHT = 14;

/**
 * Lets what is scrolled behind the sheet's header fade out below it instead of being cut off.
 * @returns The fade, hanging from the header's lower edge
 */
const HeaderFade = (): ReactElement => {
    const { colors } = useTheme();
    const { id, url } = useSvgId('fade');
    return (
        <View style={styles.fade} aria-hidden>
            <Svg width="100%" height={HEIGHT}>
                <Defs>
                    <LinearGradient id={id('down')} x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0" stopColor={colors.surface} stopOpacity={1} />
                        <Stop offset="1" stopColor={colors.surface} stopOpacity={0} />
                    </LinearGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height={HEIGHT} fill={url('down')} />
            </Svg>
        </View>
    );
};

const styles = StyleSheet.create({
    fade: { position: 'absolute', left: 0, right: 0, bottom: -HEIGHT, height: HEIGHT, pointerEvents: 'none' },
});

export default HeaderFade;
