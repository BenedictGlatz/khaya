import React, { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, TouchableOpacity } from 'react-native';
import Svg from 'react-native-svg';
import { useTranslations } from '@i18n/useTranslations';
import { CHAMELEON_FRONT, CHAMELEON_FRONT_VIEW as VIEW, ChameleonShapes } from '@shared/Chameleon';
import { useReducedMotion } from '@shared/useReducedMotion';
import { useTheme } from '@theme/ThemeContext';
import strings from './SittingChameleon.i18n';

/** Props of {@link SittingChameleon}. */
export interface SittingChameleonProps {
    /** Talking or listening: it is drawn larger. */
    isAwake: boolean;
    /** Something worked: it smiles. */
    isHappy: boolean;
    onPress: () => void;
    onLongPress: () => void;
}

/** How large it sits there, and how large it gets; its height follows. */
const WIDTH = 78;
const AWAKE_SCALE = 1.28;
const GROW_MS = 260;
const BLINK_EVERY_MS = 5200;
const BLINK_MS = 160;
const HEIGHT = (WIDTH * VIEW.height) / VIEW.width;

/**
 * The chameleon on the bottom bar (#559): a tap speaks to it, a long press writes. It blinks now and then.
 * @param props - Component props, see {@link SittingChameleonProps}
 * @returns The figure as a button
 */
const SittingChameleon = ({ isAwake, isHappy, onPress, onLongPress }: SittingChameleonProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const reducedMotion = useReducedMotion();
    const size = useRef(new Animated.Value(0)).current;
    const [isBlinking, setIsBlinking] = useState(false);

    useEffect(() => {
        const growing = Animated.timing(size, { toValue: isAwake ? 1 : 0, duration: reducedMotion ? 0 : GROW_MS, easing: Easing.out(Easing.back(1.6)), useNativeDriver: false });
        growing.start();
        return () => growing.stop();
    }, [isAwake, reducedMotion, size]);

    useEffect(() => {
        if (reducedMotion) return undefined;
        let opening: ReturnType<typeof setTimeout> | undefined;
        const timer = setInterval(() => {
            setIsBlinking(true);
            opening = setTimeout(() => setIsBlinking(false), BLINK_MS);
        }, BLINK_EVERY_MS);
        return () => {
            clearInterval(timer);
            clearTimeout(opening);
        };
    }, [reducedMotion]);

    const eyes = isHappy || isBlinking ? CHAMELEON_FRONT.happy : CHAMELEON_FRONT.watching;
    return (
        <TouchableOpacity
            onPress={onPress}
            onLongPress={onLongPress}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={t('speak')}
            accessibilityHint={t('hint')}
            testID="assistant"
        >
            <Animated.View
                style={{
                    width: size.interpolate({ inputRange: [0, 1], outputRange: [WIDTH, WIDTH * AWAKE_SCALE] }),
                    height: size.interpolate({ inputRange: [0, 1], outputRange: [HEIGHT, HEIGHT * AWAKE_SCALE] }),
                }}
            >
                <Svg width="100%" height="100%" viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}>
                    <ChameleonShapes shapes={[...CHAMELEON_FRONT.body, ...eyes]} color={colors.primary} />
                </Svg>
            </Animated.View>
        </TouchableOpacity>
    );
};

export default SittingChameleon;
