import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import Svg from 'react-native-svg';
import { MOTION } from '@features/assistant/assistantMotion';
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
    /** Opens the conversation; left out on the page that shows it. */
    onLongPress?: () => void;
    testID?: string;
}

/** How large it sits there, and how large it gets from the corner it sits in; its height follows. */
const WIDTH = 78;
const AWAKE_SCALE = 1.28;
const BLINK_EVERY_MS = 5200;
const BLINK_MS = 160;
const HEIGHT = (WIDTH * VIEW.height) / VIEW.width;

/**
 * The chameleon on the bottom bar (#559): a tap speaks to it, a long press opens the conversation. It blinks now and then.
 * @param props - Component props, see {@link SittingChameleonProps}
 * @returns The figure as a button
 */
const SittingChameleon = ({ isAwake, isHappy, onPress, onLongPress, testID = 'assistant' }: SittingChameleonProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const reducedMotion = useReducedMotion();
    const [isBlinking, setIsBlinking] = useState(false);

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
            accessibilityHint={onLongPress ? t('hint') : undefined}
            testID={testID}
        >
            <View style={[styles.figure, reducedMotion ? null : MOTION.grows, isAwake ? styles.awake : null]} testID="assistant-figure">
                <Svg width="100%" height="100%" viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}>
                    <ChameleonShapes shapes={[...CHAMELEON_FRONT.body, ...eyes]} color={colors.primary} />
                </Svg>
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    figure: {
        width: WIDTH,
        height: HEIGHT,
        transformOrigin: '100% 100%',
        transform: [{ scale: 1 }],
    },
    awake: {
        transform: [{ scale: AWAKE_SCALE }],
    },
});

export default SittingChameleon;
