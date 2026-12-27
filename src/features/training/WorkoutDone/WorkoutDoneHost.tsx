/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { TOP_FADE_HEIGHT } from '@core/constants';
import IconButton from '@shared/IconButton';
import { BackIcon } from '@shared/icons';
import { useReducedMotion } from '@shared/useReducedMotion';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { CARD_EDGE_WIDTH, PAGE_PADDING } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { useMotionClock } from '../TrainingTree/useMotionClock';
import { doneColors } from './doneColors';
import { COVERED_MS, DONE_MOTION_MS, LEAVE_MS, SHOWN_MS, STILL_MS, doneFrame, letterFrame, sceneFrame } from './doneMotion';
import type { DoneMotion } from './doneMotion';
import DonePicture from './DonePicture';
import strings from './WorkoutDone.i18n';
import { endCelebration, uncoverPage, useDoneStage } from './workoutDoneStore';
import type { DoneStage, WindowPoint } from './workoutDoneStore';

// As large as the tick it comes from, and small enough to vanish in the hole of the tree.
const TICK_SIZE = 46;
const HOLE_SIZE = 20;
// When the tree does not say where to go by then, as without a plan, it fades.
const WAIT_FOR_TREE_MS = 900;
// The words stand below the middle, under the chameleon's feet.
const WORDS_BELOW_MIDDLE = 90;

const DoneLayer = ({ stage, isReduced }: { stage: DoneStage; isReduced: boolean }): ReactElement => {
    const { workout, spot } = stage;
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const { t } = useTranslations(strings);
    const screen = useWindowDimensions();
    const topInset = useContext(SafeAreaInsetsContext)?.top ?? 0;
    const { motion, play } = useMotionClock<DoneMotion>();
    // What it does last: then it is over.
    const [ending, setEnding] = useState<'land' | 'fade' | 'back' | null>(null);
    const [isTreeOpen, setIsTreeOpen] = useState(false);
    // How far the picture was when that began: the leaves go on falling.
    const [endedAt, setEndedAt] = useState(0);
    const pictureNow = useRef(0);
    const hasLeft = useRef(false);
    const isSkipped = useRef(false);

    const middle: WindowPoint = { x: screen.width / 2, y: screen.height / 2 };
    const end = (how: 'land' | 'fade' | 'back'): void => {
        setEnding(how);
        setEndedAt(pictureNow.current);
        // With less motion nothing flies: it fades instead.
        play(isReduced ? 'fade' : how, DONE_MOTION_MS[isReduced ? 'fade' : how]);
    };

    // Before the first picture, so that it does not stand there for a moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when it comes
    useLayoutEffect(() => { if (!isReduced) play('come', DONE_MOTION_MS.come); }, []);

    const leave = async (): Promise<void> => {
        if (hasLeft.current) return;
        hasLeft.current = true;
        if (await workout.onLeave()) setIsTreeOpen(true);
        else endCelebration();
    };
    const latest = useRef(leave);
    useEffect(() => { latest.current = leave; });
    useEffect(() => {
        const timer = setTimeout(() => { void latest.current(); }, LEAVE_MS);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (!isTreeOpen || ending) return undefined;
        const go = (how: 'land' | 'fade'): void => {
            uncoverPage();
            end(how);
        };
        // The tree has told where; or it never does.
        const rest = isSkipped.current ? 0 : Math.max(0, SHOWN_MS - pictureNow.current);
        const timer = setTimeout(() => go(spot ? 'land' : 'fade'), spot ? rest : rest + WAIT_FOR_TREE_MS);
        return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once the tree is open, and again when it has told
    }, [isTreeOpen, spot]);

    useEffect(() => {
        if (ending && !motion) endCelebration();
    // Once the last motion is over.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
    }, [ending, motion === null]);

    const goBack = (): void => {
        if (hasLeft.current) return;
        hasLeft.current = true;
        workout.onBack();
        uncoverPage();
        end('back');
    };
    const skip = (): void => {
        if (motion?.kind === 'come' && motion.ms < COVERED_MS) return;
        isSkipped.current = true;
        void leave();
    };

    // In the moment between its last motion and its end it is not seen again.
    const isOver = ending !== null && !motion;
    const frame = doneFrame(motion?.kind ?? null, motion?.ms ?? 0);
    const pictureMs = isReduced ? STILL_MS : ending ? endedAt + (motion?.ms ?? 0) : motion ? motion.ms : DONE_MOTION_MS.come;
    useEffect(() => { pictureNow.current = pictureMs; });
    const words = sceneFrame(pictureMs).detail;
    const target = ending === 'land' && spot ? spot : workout.from ?? middle;
    const small = ending === 'land' ? HOLE_SIZE : TICK_SIZE;
    // In the middle it reaches into every corner.
    const size = 2 * Math.ceil(Math.hypot(middle.x, middle.y) + CARD_EDGE_WIDTH);
    const way = 1 - frame.circle;
    const toTarget = { x: (target.x - middle.x) * way, y: (target.y - middle.y) * way };
    // What stands on it goes towards the same place.
    const contentWay = 1 - frame.content.opacity;
    const minutes = t('minutes', { count: workout.minutes });
    const detail = workout.sets === null ? minutes : t('setsIn', { sets: t('sets', { count: workout.sets }), minutes });

    return (
        <View style={[StyleSheet.absoluteFill, styles.layer, { opacity: isOver ? 0 : frame.opacity }]} pointerEvents={ending ? 'none' : 'auto'} testID="workout-done">
            <View
                style={[styles.circle, {
                    width: size, height: size, borderRadius: size / 2, left: middle.x - size / 2, top: middle.y - size / 2,
                    transform: [{ translateX: toTarget.x }, { translateY: toTarget.y }, { scale: (small + (size - small) * frame.circle) / size }],
                }]}
            />
            <Pressable style={StyleSheet.absoluteFill} onPress={skip} accessibilityRole="button" accessibilityLabel={`${t('title')} ${detail}`} accessibilityHint={t('goOn')} testID="workout-done-skip">
                <View
                    style={[styles.content, {
                        opacity: frame.content.opacity,
                        transform: [{ translateX: (target.x - middle.x) * contentWay * 0.7 }, { translateY: (target.y - middle.y) * contentWay * 0.7 }, { scale: frame.content.scale }],
                    }]}
                >
                    <DonePicture width={screen.width} height={screen.height} ms={pictureMs} raysLeft={frame.rays} />
                    <View style={[styles.words, { top: middle.y + WORDS_BELOW_MIDDLE }]}>
                        <View style={styles.letters}>
                            {[...t('title')].map((letter, index) => {
                                const { opacity, drop, scale, turn } = letterFrame(pictureMs, index);
                                return <Text key={index} style={[styles.title, { opacity, transform: [{ translateY: drop }, { scale }, { rotate: `${turn}deg` }] }]}>{letter}</Text>;
                            })}
                        </View>
                        <Text style={[styles.detail, { opacity: words.opacity, transform: [{ translateY: words.drop }] }]} testID="workout-done-detail">{detail}</Text>
                    </View>
                </View>
            </Pressable>
            {/* Where the arrow of the workout page is, so it seems to stay. */}
            <View style={[styles.back, { top: topInset + TOP_FADE_HEIGHT + 16, opacity: frame.back }]}>
                <IconButton onPress={goBack} accessibilityLabel={t('back')} testID="workout-done-back"><BackIcon color={colors.text} /></IconButton>
            </View>
        </View>
    );
};

/**
 * The layer over the whole app that says "Done!" after the last set of a workout (ADR 0069): a circle grows out of the last tick, the
 * chameleon leaps for joy among flying leaves, and the circle shrinks into the tree, where the branch grows. It needs no tap; one skips it. Empty otherwise.
 * @returns The layer, or nothing
 */
const WorkoutDoneHost = (): ReactElement | null => {
    const stage = useDoneStage();
    const isReduced = useReducedMotion();
    return stage ? <DoneLayer key={stage.workout.id} stage={stage} isReduced={isReduced} /> : null;
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    layer: { overflow: 'hidden' },
    circle: {
        position: 'absolute', borderWidth: CARD_EDGE_WIDTH,
        backgroundColor: doneColors(colors, isDarkMode).circle, borderColor: doneColors(colors, isDarkMode).circleEdge,
    },
    content: { flex: 1 },
    words: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
    letters: { flexDirection: 'row' },
    title: { fontFamily: FONT_FAMILY.display700, fontSize: 54, lineHeight: 60, color: colors.text },
    detail: { ...TEXT.button, fontSize: 19, lineHeight: 25, marginTop: 6, color: colors.textSecondary },
    back: { position: 'absolute', left: PAGE_PADDING },
});

export default WorkoutDoneHost;
