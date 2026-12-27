/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useContext, useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useReducedMotion } from '@shared/useReducedMotion';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { CARD_EDGE_WIDTH, MIN_TOUCH_TARGET } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import IntroChameleon, { INTRO_MOUTH } from './IntroChameleon';
import IntroSpotlight from './IntroSpotlight';
import type { IntroTargetMap, IntroTargetName } from './IntroTargets';
import { bubblePath } from './bubblePath';
import { INTRO_STEPS } from './introSteps';
import type { IntroStep } from './introSteps';
import { useTargetRect } from './useTargetRect';
import type { Rect } from './useTargetRect';
import strings from './PlanIntro.i18n';

const SIDE = 23;
const MAX_WIDTH = 344;
const BUBBLE_HEIGHT = 112;
const CHAMELEON_X = 92;
// From the chameleon's feet up to the bubble.
const BUBBLE_LIFT = 114;
// It stands above the sheet's buttons: their height with the room around them, and what the sheet keeps free at least below.
const ABOVE_BUTTONS = 80;
const MIN_BOTTOM = 26;
// On a small screen, where the target would be under the bubble, it stands at the lower edge instead.
const LOWEST = 20;
const RING_ROOM = 16;
// From the chameleon's feet up to where the page starts to fade out.
const FADE_LIFT = 338;
// The corners of what it points at.
const RADIUS: Readonly<Record<IntroTargetName, number>> = { flow: 30, day: 16, create: 26, exercises: 26, muscles: 22 };
// On the dimmed ground, whatever the theme.
const ON_GROUND = '#CFC9BC';
const DOT_OFF = 'rgba(255, 255, 255, 0.24)';
const FADE_MS = 220;
// It comes at the latest then, should what it points at not be found.
const PATIENCE_MS = 1200;
const DOTS = Array.from({ length: INTRO_STEPS }, (_, index) => index + 1);

/** Props of {@link PlanIntro}. */
export interface PlanIntroProps {
    step: IntroStep;
    targets: IntroTargetMap;
    /** Ends it, by skipping or having read the hint. */
    onFinish: () => void;
}

/**
 * The introduction to the training plan, over the sheet: the chameleon says in a bubble what to do next, and all but that is dimmed.
 * Nothing is only shown: a tap on what is bright does it, which leads to the next step.
 * @param props - Component props, see {@link PlanIntroProps}
 * @returns The overlay
 */
const PlanIntro = ({ step, targets, onFinish }: PlanIntroProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { width, height } = useWindowDimensions();
    // Read through the context, which is null outside a SafeAreaProvider (tests).
    const inset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
    const target = useTargetRect(targets, step.target);
    const { say, number } = step;

    // It waits until the sheet has slid in, then stays from step to step.
    const isStill = useReducedMotion();
    const shown = useRef(new Animated.Value(0)).current;
    const isFound = target !== null;
    useEffect(() => {
        const wait = setTimeout(() => {
            if (isStill) shown.setValue(1);
            else Animated.timing(shown, { toValue: 1, duration: FADE_MS, useNativeDriver: false }).start();
        }, isFound ? 0 : PATIENCE_MS);
        return () => clearTimeout(wait);
    }, [isFound, isStill, shown]);

    const usualFeet = height - Math.max(MIN_BOTTOM, inset) - ABOVE_BUTTONS;
    const isUnder = target !== null && target.y < usualFeet && target.y + target.height + RING_ROOM > usualFeet - BUBBLE_LIFT - BUBBLE_HEIGHT;
    const feet = isUnder ? height - LOWEST : usualFeet;
    const bubble = { x: SIDE, y: feet - BUBBLE_LIFT - BUBBLE_HEIGHT, width: Math.min(MAX_WIDTH, width - 2 * SIDE), height: BUBBLE_HEIGHT };
    // Below the target, or not at all when that is down there.
    const isAbove = target !== null && target.y < feet;
    const fadeFrom = isAbove ? Math.max(feet - FADE_LIFT, target.y + target.height + RING_ROOM) : null;

    // Touches go through where it is bright, and to the other days down to the bubble. The hint only wants to be read.
    const free: Rect | null = target && number !== undefined ? { ...target, height: say === 'day' ? Math.max(target.height, bubble.y - target.y) : target.height } : null;
    const blocks: Rect[] = free ? [
        { x: 0, y: 0, width, height: free.y },
        { x: 0, y: free.y + free.height, width, height: Math.max(0, height - free.y - free.height) },
        { x: 0, y: free.y, width: free.x, height: free.height },
        { x: free.x + free.width, y: free.y, width: Math.max(0, width - free.x - free.width), height: free.height },
    ] : [{ x: 0, y: 0, width, height }];

    return (
        <Animated.View style={[styles.overlay, { opacity: shown }]} testID="plan-intro">
            {blocks.map((block, index) => (
                <Pressable key={index} style={[styles.block, { left: block.x, top: block.y, width: block.width, height: block.height }]} accessible={false} tabIndex={-1} testID={`intro-block-${index + 1}`} />
            ))}
            <IntroSpotlight target={target} radius={RADIUS[step.target]} width={width} height={height} fadeFrom={fadeFrom} />
            <Svg width={width} height={height} style={styles.drawing} aria-hidden>
                <Path d={bubblePath({ ...bubble, mouthX: CHAMELEON_X + INTRO_MOUTH.x + 8, mouthY: feet + INTRO_MOUTH.y })} fill={colors.surface} stroke={colors.edge} strokeWidth={CARD_EDGE_WIDTH} strokeLinejoin="round" />
            </Svg>
            <IntroChameleon x={CHAMELEON_X} y={feet} />
            <View
                style={[styles.words, { left: bubble.x, top: bubble.y, width: bubble.width }]}
                accessibilityLiveRegion="polite"
                accessibilityLabel={number === undefined ? t('hint') : t('step', { number, all: INTRO_STEPS })}
            >
                <Text style={styles.title} testID={`intro-${say}`}>{t(say)}</Text>
                <Text style={styles.more}>{t(`${say}More`)}</Text>
            </View>
            <View style={[styles.side, { top: feet - 62, right: Math.max(SIDE, width - SIDE - MAX_WIDTH) }]}>
                {number === undefined ? (
                    <Pressable style={styles.button} onPress={onFinish} accessibilityRole="button" testID="intro-done"><Text style={styles.buttonText}>{t('understood')}</Text></Pressable>
                ) : (
                    <>
                        <Pressable style={styles.skip} onPress={onFinish} accessibilityRole="button" testID="intro-skip"><Text style={styles.skipText}>{t('skip')}</Text></Pressable>
                        <View style={styles.dots} aria-hidden>
                            {DOTS.map(dot => <View key={dot} style={[styles.dot, dot === number ? styles.dotNow : null, dot <= number ? styles.dotOn : null]} />)}
                        </View>
                    </>
                )}
            </View>
        </Animated.View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    overlay: { ...StyleSheet.absoluteFillObject, pointerEvents: 'box-none' },
    block: { position: 'absolute' },
    drawing: { ...StyleSheet.absoluteFillObject, pointerEvents: 'none' },
    words: { position: 'absolute', height: BUBBLE_HEIGHT, paddingHorizontal: 22, justifyContent: 'center', gap: 4, pointerEvents: 'none' },
    title: { fontFamily: FONT_FAMILY.display600, fontSize: 24, lineHeight: 28, color: colors.text },
    more: { fontFamily: FONT_FAMILY.body600, fontSize: 16, lineHeight: 21, color: colors.textSecondary },
    side: { position: 'absolute', alignItems: 'flex-end' },
    skip: { minHeight: MIN_TOUCH_TARGET, justifyContent: 'center' },
    skipText: { ...TEXT.link, color: ON_GROUND },
    dots: { flexDirection: 'row', gap: 5 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: DOT_OFF },
    dotOn: { backgroundColor: colors.primary },
    dotNow: { width: 18 },
    button: { height: 46, borderRadius: 23, paddingHorizontal: 22, justifyContent: 'center', backgroundColor: colors.primary },
    buttonText: { ...TEXT.button, color: colors.onPrimary },
});

export default PlanIntro;
