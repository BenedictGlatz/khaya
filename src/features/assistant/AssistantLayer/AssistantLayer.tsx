/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useContext } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import AssistantBubble from '@features/assistant/AssistantBubble';
import SittingChameleon from '@features/assistant/SittingChameleon';
import { useAssistant } from '@features/assistant/useAssistant';
import { BAR_TOP_GAP, heightOfBarArea } from '@shared/BottomNav/barSpace';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useKeyboardHeight } from './useKeyboardHeight';

/** Props of {@link AssistantLayer}. */
export interface AssistantLayerProps {
    /** Whether the page on display has the chameleon on its bar. An open bubble stays in any case. */
    isOffered: boolean;
    /** Opens the settings of the AI. */
    onSetUp: () => void;
}

const SIDE_GAP = 16;
// The feet stand a little in the bar, so it sits on it.
const FEET_IN_BAR = 3;
const ABOVE_CHAMELEON = 104;
const ABOVE_KEYBOARD = 22;
const TOP_ROOM = 60;

/**
 * The chameleon on the bottom bar and its bubble, above all pages (#559, ADR 0088). While the bubble is open the rest of the app is darkened.
 * @param props - Component props, see {@link AssistantLayerProps}
 * @returns The layer, or nothing where the chameleon is not offered
 */
const AssistantLayer = ({ isOffered, onSetUp }: AssistantLayerProps): ReactElement | null => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { view, isHidden, ...actions } = useAssistant();
    const { height } = useWindowDimensions();
    const bottomInset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
    const keyboard = useKeyboardHeight();
    const isOpen = view.kind !== 'closed';
    if (!isOpen && (!isOffered || isHidden !== false)) return null;

    const isBusy = view.kind === 'listening' || view.kind === 'working';
    const feet = heightOfBarArea(bottomInset) - BAR_TOP_GAP - FEET_IN_BAR;
    const bubbleBottom = Math.max(feet + ABOVE_CHAMELEON, keyboard > 0 ? keyboard + ABOVE_KEYBOARD : 0);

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
            {isOpen ? <Pressable style={styles.backdrop} onPress={handleBackdrop} accessible={false} testID="assistant-backdrop" /> : null}
            <View style={[styles.chameleon, { bottom: feet }]} pointerEvents="box-none">
                <SittingChameleon
                    isAwake={isOpen}
                    isHappy={view.kind === 'answer' && view.lines.length > 0}
                    onPress={handlePress}
                    onLongPress={() => { if (!isBusy && view.kind !== 'asking') actions.type(); }}
                />
            </View>
            {isOpen ? (
                <View style={[styles.bubble, { bottom: bubbleBottom }]} pointerEvents="box-none">
                    <AssistantBubble view={view} actions={actions} onSetUp={() => { actions.close(); onSetUp(); }} maxHeight={height - bubbleBottom - TOP_ROOM} />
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
    },
});

export default AssistantLayer;
