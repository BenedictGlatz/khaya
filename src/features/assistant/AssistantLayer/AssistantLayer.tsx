/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useContext, useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { MOTION } from '@features/assistant/assistantMotion';
import AssistantBubble from '@features/assistant/AssistantBubble';
import { useAssistantContext } from '@features/assistant/AssistantProvider';
import { isBusy as isBusyIn } from '@features/assistant/assistantTypes';
import SittingChameleon from '@features/assistant/SittingChameleon';
import { useVisibleArea } from '@features/assistant/useVisibleArea';
import { BAR_BUTTON_TOP } from '@shared/BarButton/BarButton';
import { BAR_TOP_GAP, heightOfBarArea } from '@shared/BottomNav/barSpace';
import { useReducedMotion } from '@shared/useReducedMotion';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';

/** Props of {@link AssistantLayer}. */
export interface AssistantLayerProps {
    /** Whether the page on display has the chameleon on its bar. An open bubble stays in any case. */
    isOffered: boolean;
    /** The page has a wide button above the bar: the chameleon sits on that. */
    isOnButton: boolean;
    /** Opens the settings of the AI. */
    onSetUp: () => void;
    /** Opens the page with the conversation. */
    onOpen: () => void;
}

const SIDE_GAP = 16;
// The feet stand a little in the bar, so it sits on it.
const FEET_IN_BAR = 3;
const HOP_MS = 260;
const ABOVE_CHAMELEON = 104;
const ABOVE_KEYBOARD = 22;
const TOP_ROOM = 60;

/**
 * The chameleon on the bottom bar and its bubble, above all pages (#559, ADR 0088). While the bubble is open the rest of the app is darkened.
 * @param props - Component props, see {@link AssistantLayerProps}
 * @returns The layer, or nothing where the chameleon is not offered
 */
const AssistantLayer = ({ isOffered, isOnButton, onSetUp, onOpen }: AssistantLayerProps): ReactElement | null => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { view, isHidden, draft, ...actions } = useAssistantContext();
    const { height } = useWindowDimensions();
    const bottomInset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
    const { keyboard } = useVisibleArea();
    const isOpen = view.kind !== 'closed';
    const reducedMotion = useReducedMotion();
    // It hops up and down as the page with the button comes and goes.
    const button = BAR_TOP_GAP + BAR_BUTTON_TOP;
    const lift = useRef(new Animated.Value(isOnButton ? button : 0)).current;
    useEffect(() => {
        const hop = Animated.timing(lift, { toValue: isOnButton ? button : 0, duration: reducedMotion ? 0 : HOP_MS, easing: Easing.out(Easing.back(1.4)), useNativeDriver: false });
        hop.start();
        return () => hop.stop();
    }, [button, isOnButton, lift, reducedMotion]);
    if (!isOpen && (!isOffered || isHidden !== false)) return null;

    const isBusy = isBusyIn(view);
    const feet = heightOfBarArea(bottomInset) - BAR_TOP_GAP - FEET_IN_BAR;
    const bubbleBottom = Math.max(feet + (isOnButton ? button : 0) + ABOVE_CHAMELEON, keyboard > 0 ? keyboard + ABOVE_KEYBOARD : 0);

    const handlePress = (): void => {
        if (isBusy) actions.close();
        // A question before something is deleted wants a button.
        else if (view.kind !== 'asking') actions.speak();
    };
    // While it works or asks, a tap beside the bubble must not end it by accident.
    const handleBackdrop = (): void => {
        if (view.kind !== 'working' && view.kind !== 'asking') actions.close();
    };

    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            {isOpen ? <Pressable style={[styles.backdrop, reducedMotion ? null : MOTION.fades]} onPress={handleBackdrop} accessible={false} testID="assistant-backdrop" /> : null}
            <Animated.View style={[styles.chameleon, { bottom: Animated.add(lift, feet) }]} pointerEvents="box-none">
                <SittingChameleon
                    isAwake={isOpen}
                    isHappy={view.kind === 'answer' && view.lines.length > 0}
                    onPress={handlePress}
                    onLongPress={onOpen}
                />
            </Animated.View>
            {isOpen ? (
                <View style={[styles.bubble, reducedMotion ? null : MOTION.pops, { bottom: bubbleBottom }]} pointerEvents="box-none">
                    <AssistantBubble view={view} actions={actions} draft={draft} onSetUp={() => { actions.close(); onSetUp(); }} maxHeight={height - bubbleBottom - TOP_ROOM} />
                </View>
            ) : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: colors.backdrop,
    },
    chameleon: {
        position: 'absolute',
        right: SIDE_GAP,
    },
    bubble: {
        position: 'absolute',
        left: SIDE_GAP,
        right: SIDE_GAP,
        maxWidth: 480,
        marginLeft: 'auto',
        // It comes out of its tail, above the chameleon.
        transformOrigin: '86% 100%',
    },
});

export default AssistantLayer;
