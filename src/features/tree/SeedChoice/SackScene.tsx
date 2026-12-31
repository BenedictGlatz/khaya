import React, { useEffect, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, SvgXml } from 'react-native-svg';
import type { TreeSeed } from '@core/tree';
import { TREE_SEEDS } from '@core/tree';
import { useTranslations } from '@i18n/useTranslations';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import choice from '../data/seedChoice.generated.json';
import type { Box, ChoiceRoom } from './choiceLayout';
import { HINT_LINE, headingLine, isLowRoom, layOutSack } from './choiceLayout';
import {
    BREATH_MS, OPEN_MS, READY_MS, SACK_GOES, SACK_GONE_MS, SHAKE_MS, bellyLight, breath, fade, follow, loopOpen, neckOpen, sackHigh, sackPlace, sackSeen,
    sackShrinks, sackSinks, sackTurn, sackWide, seedJump,
} from './choiceMotion';
import { SackBack, SackFront } from './Sack';
import type { Brightness } from './Sack';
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
const INTRO_FADE_MS = 150;
const HINT_FADE_MS = 300;
// How far a seed rises above the opening, measured by the sack's width.
const RISE_OF_WIDTH = 0.56;
const QUESTION_AFTER_MS = 1100;
const CALM_READY_MS = 250;
const TURNS = { inputRange: [-360, 360], outputRange: ['-360deg', '360deg'] };

/**
 * The first scene of the seed choice: a sack with three lights in it. A tap opens it, the seeds jump out, the
 * empty sack fades away, and a tap on one of the seeds shows its world.
 * @param props - Component props, see {@link SackSceneProps}
 * @returns The scene
 */
const SackScene = ({ room, order, isCalm, onLook }: SackSceneProps): ReactElement => {
    const { t } = useTranslations(strings);
    const layout = useMemo(() => layOutSack(room), [room]);
    const jumps = useMemo(() => layout.seeds.map((box, index) =>
        seedJump(index, layout.mouth.x - box.x - box.width / 2, layout.mouth.y - box.y - box.height / 2, layout.open.width * RISE_OF_WIDTH)), [layout]);
    const [clock] = useState(() => new Animated.Value(0));
    const [breathing] = useState(() => new Animated.Value(0));
    const [isOpening, setIsOpening] = useState(false);
    const [isReady, setIsReady] = useState(false);
    // How far the sack is open, how many of the seeds are out of its neck, and whether it has faded away.
    const [posture, setPosture] = useState({ neck: 0, loop: 0, seedsOut: 0, isGone: false });

    useEffect(() => {
        if (isCalm) return undefined;
        const loop = Animated.loop(Animated.timing(breathing, { toValue: BREATH_MS, duration: BREATH_MS, easing: Easing.linear, useNativeDriver: false }));
        loop.start();
        return () => loop.stop();
    }, [breathing, isCalm]);
    useEffect(() => {
        if (!isOpening) return undefined;
        const ready = setTimeout(() => setIsReady(true), isCalm ? CALM_READY_MS : READY_MS);
        const listener = clock.addListener(({ value }) => setPosture((last) => {
            const next = { neck: neckOpen(value), loop: loopOpen(value), seedsOut: jumps.filter((jump) => jump.isOutAt(value)).length, isGone: value >= SACK_GONE_MS };
            // Once the cloth is still, nothing is drawn again.
            return next.neck === last.neck && next.loop === last.loop && next.seedsOut === last.seedsOut && next.isGone === last.isGone ? last : next;
        }));
        if (isCalm) clock.setValue(OPEN_MS);
        else Animated.timing(clock, { toValue: OPEN_MS, duration: OPEN_MS, easing: Easing.linear, useNativeDriver: false }).start();
        return () => {
            clearTimeout(ready);
            clock.removeListener(listener);
            clock.stopAnimation();
        };
    }, [isOpening, isCalm, clock, jumps]);

    const motion = useMemo(() => {
        const { closed, open } = layout;
        const between = (name: keyof Box) => follow(clock, [SHAKE_MS, OPEN_MS], (time) => sackPlace(time, closed[name], open[name]));
        const shrinks = follow(clock, SACK_GOES, sackShrinks);
        const whole: [number, number] = [0, SHAKE_MS + 600];
        return {
            jumps: jumps.map(({ span, x, y, size, turn, opacity }) => ({
                opacity: follow(clock, span, opacity),
                transform: [
                    { translateX: follow(clock, span, x) }, { translateY: follow(clock, span, y) },
                    { scale: follow(clock, span, size) }, { rotate: follow(clock, span, turn).interpolate(TURNS) },
                ],
            })),
            sack: {
                left: between('x'), top: between('y'), width: between('width'), height: between('height'),
                opacity: follow(clock, SACK_GOES, sackSeen),
                transform: [
                    { translateY: follow(clock, SACK_GOES, (time) => sackSinks(time) * open.height) }, { scale: shrinks },
                    { rotate: follow(clock, whole, sackTurn).interpolate(TURNS) },
                    { scaleX: follow(clock, whole, sackWide) }, { scaleY: follow(clock, whole, sackHigh) },
                ],
            },
            introGoes: fade(clock, SHAKE_MS, INTRO_FADE_MS, 1, 0),
            hintGoes: fade(clock, SHAKE_MS, HINT_FADE_MS, 1, 0),
            questionComes: fade(clock, SHAKE_MS + QUESTION_AFTER_MS, FADE_MS, 0, 1),
        };
    }, [layout, clock, jumps]);
    // Each of the three lights breathes in its own time, until the sack is opened. Then it goes out with its seed.
    const lights = useMemo(() => {
        const lightOf = (seed: TreeSeed): Brightness => {
            if (isOpening) return follow(clock, [SHAKE_MS, READY_MS], (time) => bellyLight(time, order.indexOf(seed)));
            const ahead = TREE_SEEDS.indexOf(seed) / TREE_SEEDS.length;
            return isCalm ? 1 : follow(breathing, [0, BREATH_MS], (time) => breath(time / BREATH_MS + ahead));
        };
        return { moon: lightOf('moon'), curl: lightOf('curl'), lantern: lightOf('lantern') };
    }, [breathing, clock, isCalm, isOpening, order]);

    const heading = [styles.heading, BALANCED_TEXT, isLowRoom(room) && styles.lowHeading, { lineHeight: headingLine(room) }];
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
            {posture.isGone ? null : <Animated.View style={[styles.sack, motion.sack]}>
                <Pressable
                    style={StyleSheet.absoluteFill} disabled={isOpening} onPress={() => setIsOpening(true)}
                    accessibilityRole="button" accessibilityLabel={t('openSack')} testID="seed-sack"
                >
                    <SackBack neck={posture.neck} />
                </Pressable>
            </Animated.View>}
            {/* The seeds rise between the sack's inner side and this front wall, and lie before it once they are out. */}
            {posture.isGone ? null : <Animated.View style={[styles.sack, styles.front, motion.sack]} pointerEvents="none">
                <SackFront neck={posture.neck} loop={posture.loop} lights={lights} />
            </Animated.View>}
            <Animated.View style={[styles.text, { top: layout.hintTop, opacity: motion.hintGoes }]} pointerEvents="none">
                <Text style={styles.hint}>{t('tapSack')}</Text>
            </Animated.View>
            {isOpening ? order.map((seed, index) => {
                const box = layout.seeds[index];
                if (!box) return null;
                return (
                    <Animated.View key={seed} style={[styles.seed, index < posture.seedsOut && styles.seedOut, { left: box.x, top: box.y, width: box.width, height: box.height }, motion.jumps[index]]}>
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

const styles = StyleSheet.create({
    scene: { ...StyleSheet.absoluteFillObject, backgroundColor: CHOICE_COLORS.night },
    ground: { position: 'absolute', left: 0 },
    // The lowest band of the ground goes on under the bottom bar.
    below: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: CHOICE_COLORS.ground[2] },
    text: { position: 'absolute', left: 24, right: 24 },
    heading: { fontFamily: FONT_FAMILY.display700, fontSize: 28, color: CHOICE_COLORS.text, textAlign: 'center' },
    lowHeading: { fontSize: 26 },
    hint: { ...TEXT.button, fontFamily: FONT_FAMILY.body700, lineHeight: HINT_LINE, color: CHOICE_COLORS.softText, textAlign: 'center' },
    sack: { position: 'absolute', transformOrigin: '50% 100%' },
    front: { zIndex: 2 },
    seed: { position: 'absolute', zIndex: 1 },
    seedOut: { zIndex: 3 },
});

export default SackScene;
