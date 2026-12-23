import React, { useEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, Dimensions } from 'react-native';
import type { StyleProp, View, ViewStyle } from 'react-native';
import { onPageFrame } from './lickStore';
import type { PageFrame } from './lickStore';
import { queuePlaces } from './suctionQueue';
import type { QueuedPiece } from './suctionQueue';
import { piecePose, stretched } from './suction';

/** Props of {@link SuctionPiece}. */
export interface SuctionPieceProps {
    children: ReactNode;
    /** Whether it is swallowed last: the card the chameleon sits on. */
    isLast?: boolean;
    /** Where it stands among the others; its margins belong here, not on the children. */
    style?: StyleProp<ViewStyle>;
}

// The pieces that take part in the show that is going on, with where they are.
const queue = new Map<number, QueuedPiece>();
let nextId = 0;

const degrees = (value: Animated.Value | Animated.AnimatedMultiplication<number>): Animated.AnimatedInterpolation<string> =>
    value.interpolate({ inputRange: [-720, 720], outputRange: ['-720deg', '720deg'] });

/**
 * A piece of the page the black hole can swallow, or that jumps when the glass breaks: the greeting, a
 * card, the bottom bar. Only while such a show goes on it is moved; otherwise it is a plain view.
 * @param props - Component props, see {@link SuctionPieceProps}
 * @returns The piece with its children
 */
const SuctionPiece = ({ children, isLast = false, style }: SuctionPieceProps): ReactElement => {
    const box = useRef<View>(null);
    const [isMoving, setIsMoving] = useState(false);
    const move = useRef({ x: new Animated.Value(0), y: new Animated.Value(0), turn: new Animated.Value(0), scale: new Animated.Value(1), long: new Animated.Value(1), thin: new Animated.Value(1), along: new Animated.Value(0) }).current;

    useEffect(() => {
        const id = nextId++;
        let isAsked = false;
        const follow = (frame: PageFrame | null): void => {
            if (!frame) {
                queue.delete(id);
                isAsked = false;
                move.x.setValue(0);
                move.y.setValue(0);
                move.turn.setValue(0);
                move.scale.setValue(1);
                move.long.setValue(1);
                move.thin.setValue(1);
                move.along.setValue(0);
                setIsMoving(false);
                return;
            }
            if (!isAsked) {
                // Measured while everything is still in its place.
                isAsked = true;
                setIsMoving(true);
                box.current?.measureInWindow((x, y, width, height) => {
                    if (!isAsked) return;
                    const isShown = y + height > 0 && y < Dimensions.get('window').height && width > 0;
                    queue.set(id, { middle: { x: x + width / 2, y: y + height / 2 }, isLast, isShown });
                });
            }
            const own = queue.get(id);
            if (!own) return;
            const pose = piecePose(frame.effect, frame.time, own.middle, frame.hole, queuePlaces(queue, frame.hole).get(id) ?? 0);
            move.x.setValue(pose.x * frame.strength);
            move.y.setValue(pose.y * frame.strength);
            move.turn.setValue(pose.turn * frame.strength);
            move.scale.setValue(1 + (pose.scale - 1) * frame.strength);
            const { long, thin } = stretched(pose.stretch * frame.strength);
            move.long.setValue(long);
            move.thin.setValue(thin);
            move.along.setValue(pose.along);
        };
        const stop = onPageFrame(follow);
        return () => {
            stop();
            queue.delete(id);
        };
    }, [isLast, move]);

    const transform = [
        { translateX: move.x }, { translateY: move.y },
        // Drawn out towards the hole: turned that way, stretched, and turned back.
        { rotate: degrees(move.along) }, { scaleX: move.long }, { scaleY: move.thin }, { rotate: degrees(Animated.multiply(move.along, -1)) },
        { rotate: degrees(move.turn) },
        { scale: move.scale },
    ];
    return <Animated.View ref={box} pointerEvents="box-none" style={isMoving ? [style, { transform }] : style}>{children}</Animated.View>;
};

export default SuctionPiece;
