/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useContext, useEffect, useLayoutEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { REST_EXTENSION_SECONDS } from '@core/constants';
import { playSound } from '@core/sound';
import { formatRest } from '@core/training';
import { heightOfBarArea } from '@shared/BottomNav/barSpace';
import Button from '@shared/Button';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { CARD_EDGE_WIDTH } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { PlayIcon } from '@shared/icons';
import { useMotionClock } from '../TrainingTree/useMotionClock';
import RestCapsule, { ringInCapsule } from './RestCapsule';
import { REST_DELAY_MS, REST_MOTION_MS, RING_LINE, RING_RADIUS, RING_SHRUNK, pullLeft, restFrame } from './restMotion';
import type { RestMotion } from './restMotion';
import RestRing from './RestRing';
import strings from './RestTimer.i18n';
import { useCountdown } from './useCountdown';
import { useSwipeDown } from './useSwipeDown';

const RING_ROOM = 2 * RING_RADIUS + RING_LINE + 8;
// Wider than its room in the sheet: on the way into the capsule its line grows.
const RING_CANVAS = 300;
const GAP = 18;
const BUTTON_HEIGHT = 64;
const BUTTON_GAP = 10;
const OTHER_HEIGHT = 60;
const BOTTOM_PADDING = 28;
const CAPSULE_GAP = 8;
// Where the large figures go while they fade, and how small they get.
const FIGURES_WAY = { x: -11, y: 40, scale: 0.62 } as const;

/** Props of {@link RestTimer}. Give it a `key` of its own for each rest. */
export interface RestTimerProps {
    /** When the rest is over, in milliseconds. */
    endsAt: number;
    /** How long it is in all, in seconds. */
    seconds: number;
    /** Whether it comes large, or as the small capsule. */
    startsBig: boolean;
    /** What comes after it: the exercise, and its next set. */
    title: string;
    detail: string;
    /** Offers another exercise, for when the machine of the next one may be taken: it makes the rest small, so the list can be reached. */
    canChoose: boolean;
    /** Whether the device asks for less motion. */
    isReduced: boolean;
    onExtend: () => void;
    /** Called when it is over or was ended, once it has gone from the page. */
    onGone: () => void;
}

/**
 * The rest after a set (ADR 0069). Large, it is a sheet with a ring, so that the rest is for resting; swiped away it becomes a small
 * capsule above the bottom bar, which a tap makes large again. When it is over it goes by itself, with a sound.
 * @param props - Component props, see {@link RestTimerProps}
 * @returns The rest, over the page
 */
const RestTimer = ({ endsAt, seconds, startsBig, title, detail, canChoose, isReduced, onExtend, onGone }: RestTimerProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const screen = useWindowDimensions();
    const bottomInset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
    const [isBig, setIsBig] = useState(startsBig);
    const [isLeaving, setIsLeaving] = useState(false);
    const [sheetHeight, setSheetHeight] = useState(screen.height);
    const { motion, play } = useMotionClock<RestMotion>();
    const kind = motion?.kind ?? null;
    const ms = motion?.ms ?? 0;

    const move = (to: RestMotion, delay = 0): void => {
        if (!isReduced) play(to, REST_MOTION_MS[to], delay);
    };
    // Before the first picture, so that it does not stand there for a moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when it comes
    useLayoutEffect(() => move(startsBig ? 'rise' : 'appear', REST_DELAY_MS), []);

    const leave = (): void => {
        if (isLeaving) return;
        setIsLeaving(true);
        move(isBig ? 'sink' : 'vanish');
    };
    useEffect(() => {
        if (isLeaving && !motion) onGone();
    // Once the last motion is over.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
    }, [isLeaving, motion === null]);

    const millisecondsLeft = useCountdown(endsAt, wasMissed => {
        if (!wasMissed) playSound('phase');
        leave();
    });
    const secondsLeft = Math.ceil(millisecondsLeft / 1000);
    const left = Math.min(1, millisecondsLeft / (seconds * 1000));

    const resize = (toBig: boolean): void => {
        if (isLeaving || toBig === isBig) return;
        setIsBig(toBig);
        move(toBig ? 'grow' : 'shrink');
    };
    const { isHeld, pulled, panHandlers } = useSwipeDown(isAway => {
        if (isAway) resize(false);
        else move('settle');
    });

    const frame = restFrame(kind, ms, isBig);
    const isFlying = kind === 'shrink' || kind === 'grow';
    // During its delay nothing is there yet, and the page can still be used.
    const isWaiting = kind === 'rise' && ms === 0;
    const isOverPage = !isWaiting && (isBig || isFlying || kind === 'sink') && !(isLeaving && !motion);
    const pull = isHeld ? pulled : pullLeft(kind, ms, pulled);

    const pad = Math.max(BOTTOM_PADDING, bottomInset);
    const capsuleBottom = heightOfBarArea(bottomInset) + CAPSULE_GAP;
    const ringMiddle = pad + BUTTON_HEIGHT + (canChoose ? BUTTON_GAP + OTHER_HEIGHT : 0) + GAP + RING_ROOM / 2;
    const target = ringInCapsule(secondsLeft);
    const ringDown = isFlying ? (ringMiddle - capsuleBottom - target.bottom) * frame.flight : sheetHeight * frame.down;
    const { way } = frame.figures;

    const capsule = (isMoving: boolean): ReactElement => (
        <RestCapsule
            left={left}
            secondsLeft={secondsLeft}
            frame={frame}
            bottom={capsuleBottom}
            isRingAway={isMoving}
            label={t('enlarge', { time: formatRest(secondsLeft) })}
            onPress={isMoving || isLeaving ? undefined : () => resize(true)}
        />
    );

    return (
        <>
            {isBig || isOverPage ? null : capsule(false)}
            <Modal visible={isOverPage} transparent animationType="none" onRequestClose={() => resize(false)}>
                <Pressable style={StyleSheet.absoluteFill} onPress={() => resize(false)} accessibilityLabel={t('shrink')} testID="rest-backdrop">
                    <View style={[styles.dim, { opacity: frame.dim }]} />
                </Pressable>
                {isFlying ? capsule(true) : null}
                <View
                    style={[styles.sheet, { paddingBottom: pad, transform: [{ translateY: sheetHeight * frame.down + pull }] }]}
                    onLayout={({ nativeEvent }) => setSheetHeight(nativeEvent.layout.height)}
                    testID="rest-sheet"
                    {...panHandlers}
                >
                    <View style={styles.handle} />
                    <View style={[styles.words, { opacity: frame.words }]}>
                        <Text style={styles.title} numberOfLines={1}>{title}</Text>
                        <Text style={styles.detail} numberOfLines={1} testID="rest-next">{detail}</Text>
                    </View>
                    <View style={styles.ringRoom}>
                        <Text style={[styles.rest, { opacity: frame.words }]}>{t('rest')}</Text>
                        <Text
                            style={[styles.time, { opacity: frame.figures.opacity, transform: [{ translateX: FIGURES_WAY.x * way }, { translateY: FIGURES_WAY.y * way }, { scale: 1 - (1 - FIGURES_WAY.scale) * way }] }]}
                            accessibilityRole="timer"
                            testID="rest-left"
                        >
                            {formatRest(secondsLeft)}
                        </Text>
                    </View>
                    <View style={[styles.actions, { opacity: frame.words }]}>
                        <View style={styles.buttons}>
                            <Button haptic variant="secondary" title={t('extend', { seconds: REST_EXTENSION_SECONDS })} onPress={onExtend} style={styles.extend} textStyle={styles.buttonText} testID="rest-extend" />
                            <Button haptic title={t('goOn')} icon={<PlayIcon color={colors.onPrimary} size={22} />} onPress={leave} style={styles.goOn} textStyle={styles.buttonText} testID="rest-close" />
                        </View>
                        {canChoose ? <Button haptic variant="secondary" title={t('chooseOther')} onPress={() => resize(false)} style={styles.other} testID="rest-choose" /> : null}
                    </View>
                </View>
                <View
                    style={[styles.ring, {
                        bottom: ringMiddle - RING_CANVAS / 2,
                        left: (screen.width - RING_CANVAS) / 2,
                        transform: [{ translateX: isFlying ? target.x * frame.flight : 0 }, { translateY: ringDown + pull }, { scale: 1 - (1 - RING_SHRUNK) * frame.flight }],
                    }]}
                    pointerEvents="none"
                >
                    <RestRing left={left} radius={RING_RADIUS} line={frame.ringLine} size={RING_CANVAS} />
                </View>
            </Modal>
        </>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    dim: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.overlay },
    sheet: {
        position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 10, paddingHorizontal: 15, gap: GAP,
        backgroundColor: colors.surface, borderWidth: CARD_EDGE_WIDTH, borderBottomWidth: 0, borderColor: colors.edge, borderTopLeftRadius: 34, borderTopRightRadius: 34,
    },
    handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 2.5, backgroundColor: colors.edge },
    words: { alignItems: 'center' },
    title: { ...TEXT.section, fontSize: 24, lineHeight: 29, color: colors.text },
    detail: { ...TEXT.secondary, fontSize: 16, lineHeight: 22, color: colors.textSecondary },
    ringRoom: { height: RING_ROOM, alignItems: 'center', justifyContent: 'center', paddingBottom: 14 },
    rest: { ...TEXT.button, color: colors.textSecondary },
    time: { fontFamily: FONT_FAMILY.display700, fontSize: 72, lineHeight: 78, fontVariant: ['tabular-nums'], color: colors.text },
    ring: { position: 'absolute', width: RING_CANVAS, height: RING_CANVAS },
    actions: { gap: BUTTON_GAP },
    buttons: { flexDirection: 'row', gap: BUTTON_GAP },
    extend: { width: 108, height: BUTTON_HEIGHT, borderRadius: BUTTON_HEIGHT / 2, paddingHorizontal: 0 },
    goOn: { flex: 1, height: BUTTON_HEIGHT, borderRadius: BUTTON_HEIGHT / 2 },
    buttonText: { fontSize: 18, lineHeight: 23 },
    other: { height: OTHER_HEIGHT, borderRadius: OTHER_HEIGHT / 2 },
});

export default RestTimer;
