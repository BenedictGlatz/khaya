import React, { useEffect, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, SvgXml } from 'react-native-svg';
import type { TreeSeed } from '@core/tree';
import { useTranslations } from '@i18n/useTranslations';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import choice from '../data/seedChoice.generated.json';
import { mix } from '../engine/maths';
import type { Box, ChoiceRoom } from './choiceLayout';
import { isLowRoom, layOutSack } from './choiceLayout';
import { BREATH_MS, OPEN_MS, READY_MS, SHAKE_MS, breath, fade, follow, sackHigh, sackSlump, sackTurn, sackWay, sackWide, seedJump } from './choiceMotion';
import OpenSack from './OpenSack';
import { BALANCED_TEXT } from './balancedText';
import strings from './SeedChoice.i18n';
import { CHOICE_COLORS } from './seedWorlds';

/** Props of {@link SackScene}. */
export interface SackSceneProps {
    room: ChoiceRoom;
    /** The seeds in the order they come out of the sack. */
    order: readonly TreeSeed[];
    isCalm: boolean;
    /** Called with a tapped seed and where it lies. */
    onLook: (seed: TreeSeed, from: Box) => void;
}

const FADE_MS = 350;
const CLOTH_FADE_MS = 160;
const QUESTION_AFTER_MS = 1100;
const CALM_READY_MS = 250;
const TURNS = { inputRange: [-360, 360], outputRange: ['-360deg', '360deg'] };

/**
 * The first scene of the seed choice: a sack with three lights in it. A tap opens it, the seeds jump out, and
 * a tap on one of them shows its world.
 * @param props - Component props, see {@link SackSceneProps}
 * @returns The scene
 */
const SackScene = ({ room, order, isCalm, onLook }: SackSceneProps): ReactElement => {
    const { t } = useTranslations(strings);
    const layout = useMemo(() => layOutSack(room), [room]);
    const [clock] = useState(() => new Animated.Value(0));
    const [breathing] = useState(() => new Animated.Value(0));
    const [isOpening, setIsOpening] = useState(false);
    const [isReady, setIsReady] = useState(false);
    const [slump, setSlump] = useState(0);

    useEffect(() => {
        if (isCalm) return undefined;
        const loop = Animated.loop(Animated.timing(breathing, { toValue: 1, duration: BREATH_MS, easing: Easing.linear, useNativeDriver: false }));
        loop.start();
        return () => loop.stop();
    }, [breathing, isCalm]);
    useEffect(() => {
        if (!isOpening) return undefined;
        const ready = setTimeout(() => setIsReady(true), isCalm ? CALM_READY_MS : READY_MS);
        const listener = clock.addListener(({ value }) => setSlump(sackSlump(value)));
        if (isCalm) clock.setValue(OPEN_MS);
        else Animated.timing(clock, { toValue: OPEN_MS, duration: OPEN_MS, easing: Easing.linear, useNativeDriver: false }).start();
        return () => {
            clearTimeout(ready);
            clock.removeListener(listener);
            clock.stopAnimation();
        };
    }, [isOpening, isCalm, clock]);

    const motion = useMemo(() => {
        const { closed, open, mouth } = layout;
        const move: [number, number] = [SHAKE_MS, SHAKE_MS + 700];
        const jumps = layout.seeds.map((box, index) => {
            const jump = seedJump(index, mouth.x - box.x - box.width / 2, mouth.y - box.y - box.height / 2, room.height);
            return {
                opacity: follow(clock, jump.span, jump.opacity),
                transform: [
                    { translateX: follow(clock, jump.span, jump.x) }, { translateY: follow(clock, jump.span, jump.y) },
                    { scale: follow(clock, jump.span, jump.size) }, { rotate: follow(clock, jump.span, jump.turn).interpolate(TURNS) },
                ],
            };
        });
        const between = (name: keyof Box) => follow(clock, move, (time) => mix(closed[name], open[name], sackWay(time)));
        const whole: [number, number] = [0, SHAKE_MS + 600];
        return {
            jumps,
            sack: {
                left: between('x'), top: between('y'), width: between('width'), height: between('height'),
                transform: [
                    { rotate: follow(clock, whole, sackTurn).interpolate(TURNS) },
                    { scaleX: follow(clock, whole, sackWide) }, { scaleY: follow(clock, whole, sackHigh) },
                ],
            },
            opened: fade(clock, SHAKE_MS, CLOTH_FADE_MS, 0, 1),
            closed: fade(clock, SHAKE_MS, CLOTH_FADE_MS, 1, 0),
            introGoes: fade(clock, SHAKE_MS, FADE_MS, 1, 0),
            questionComes: fade(clock, SHAKE_MS + QUESTION_AFTER_MS, FADE_MS, 0, 1),
        };
    }, [layout, clock, room.height]);
    // Each of the three lights breathes in its own time.
    const lights = useMemo(() => [0, 1 / 3, 2 / 3].map((ahead) => (isCalm ? 1 : breathing.interpolate({ inputRange: Array.from({ length: 61 }, (_, step) => step / 60), outputRange: Array.from({ length: 61 }, (_, step) => breath(step / 60 + ahead)) }))), [breathing, isCalm]);

    const heading = [styles.heading, BALANCED_TEXT, isLowRoom(room) && styles.lowHeading];
    return (
        <View style={styles.scene} testID="sack-scene">
            <Svg style={[styles.ground, { top: room.height * 0.54, height: room.height * 0.46 }]} viewBox="0 0 390 390" preserveAspectRatio="none" width="100%" height={room.height * 0.46}>
                <Path d="M0 10Q98 0 195 10T390 10V390H0z" fill={CHOICE_COLORS.ground[0]} />
                <Path d="M0 130Q98 140 195 130T390 130V390H0z" fill={CHOICE_COLORS.ground[1]} />
                <Path d="M0 260Q98 250 195 260T390 260V390H0z" fill={CHOICE_COLORS.ground[2]} />
            </Svg>
            <View style={[styles.below, { top: room.height - 1 }]} />
            <Animated.View style={[styles.text, { top: layout.introTop, opacity: motion.introGoes }]} aria-hidden={isOpening}>
                <Text style={heading} accessibilityRole="header">{t('intro')}</Text>
            </Animated.View>
            <Animated.View style={[styles.text, { top: layout.questionTop, opacity: motion.questionComes }]} aria-hidden={!isReady}>
                <Text style={heading} accessibilityRole="header" accessibilityLiveRegion="polite">{isReady || isOpening ? t('question') : ''}</Text>
            </Animated.View>
            <Animated.View style={[styles.sack, motion.sack]}>
                <Pressable
                    style={StyleSheet.absoluteFill} disabled={isOpening} onPress={() => setIsOpening(true)}
                    accessibilityRole="button" accessibilityLabel={t('openSack')} testID="seed-sack"
                >
                    <Animated.View style={[StyleSheet.absoluteFill, { opacity: motion.closed }]}>
                        <SackLayer xml={choice.closedSack.cloth} />
                        {choice.closedSack.lights.map((light, index) => <SackLayer key={index} xml={light} opacity={lights[index]} />)}
                        <SackLayer xml={choice.closedSack.cord} />
                    </Animated.View>
                    <Animated.View style={[StyleSheet.absoluteFill, { opacity: motion.opened }]}>
                        {isOpening ? <OpenSack slump={slump} light={lights[0] ?? 1} /> : null}
                    </Animated.View>
                </Pressable>
            </Animated.View>
            <Animated.View style={[styles.text, { top: layout.hintTop, opacity: motion.introGoes }]} pointerEvents="none">
                <Text style={styles.hint}>{t('tapSack')}</Text>
            </Animated.View>
            {isOpening ? order.map((seed, index) => {
                const box = layout.seeds[index];
                if (!box) return null;
                return (
                    <Animated.View key={seed} style={[styles.seed, { left: box.x, top: box.y, width: box.width, height: box.height }, motion.jumps[index]]}>
                        <Pressable
                            style={StyleSheet.absoluteFill} disabled={!isReady} onPress={() => onLook(seed, box)}
                            accessibilityRole="button" accessibilityLabel={t(`${seed}Seed`)} testID={`seed-${seed}`}
                        >
                            <SvgXml xml={choice.seeds[seed].shining} width="100%" height="100%" />
                        </Pressable>
                    </Animated.View>
                );
            }) : null}
            <View style={[styles.text, { top: room.height - layout.secondHintBottom - HINT_LINE, opacity: isReady ? 1 : 0 }]} pointerEvents="none">
                <Text style={styles.hint}>{t('tapSeed')}</Text>
            </View>
        </View>
    );
};

const SackLayer = ({ xml, opacity = 1 }: { xml: string; opacity?: Animated.AnimatedInterpolation<number> | number }): ReactElement => (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
        <SvgXml xml={xml} width="100%" height="100%" />
    </Animated.View>
);

const HINT_LINE = 22.4;

const styles = StyleSheet.create({
    scene: { ...StyleSheet.absoluteFillObject, backgroundColor: CHOICE_COLORS.night },
    ground: { position: 'absolute', left: 0 },
    // The lowest band of the ground goes on under the bottom bar.
    below: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: CHOICE_COLORS.ground[2] },
    text: { position: 'absolute', left: 24, right: 24 },
    heading: { fontFamily: FONT_FAMILY.display700, fontSize: 28, lineHeight: 33.04, color: CHOICE_COLORS.text, textAlign: 'center' },
    lowHeading: { fontSize: 26, lineHeight: 30.68 },
    hint: { ...TEXT.button, fontFamily: FONT_FAMILY.body700, lineHeight: HINT_LINE, color: CHOICE_COLORS.softText, textAlign: 'center' },
    sack: { position: 'absolute', transformOrigin: '50% 100%' },
    seed: { position: 'absolute' },
});

export default SackScene;
