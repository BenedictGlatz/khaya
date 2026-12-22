import React, { useCallback, useRef } from 'react';
import type { ReactElement } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useReducedMotion } from '@shared/useReducedMotion';
import { BREATH_MS, BREATH_NARROWER, BREATH_TALLER } from './breath';
import type { BreathingProps } from './breath';

const BREATH: Keyframe[] = [{ transform: 'scale(1, 1)' }, { transform: `scale(${BREATH_NARROWER}, ${BREATH_TALLER})` }];

/**
 * A layer that breathes for as long as its page is shown (web), see Breathing.tsx. The browser moves
 * it, so a resting Start page runs no JavaScript for it.
 * @param props - Component props, see {@link BreathingProps}
 * @returns The layer with its children
 */
const Breathing = ({ width, height, feet, children }: BreathingProps): ReactElement => {
    const reducedMotion = useReducedMotion();
    const layer = useRef<HTMLDivElement>(null);
    useFocusEffect(useCallback(() => {
        if (reducedMotion) return undefined;
        const breathing = layer.current?.animate?.(BREATH, {
            duration: BREATH_MS / 2, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out',
        });
        return () => breathing?.cancel();
    }, [reducedMotion]));
    return (
        <div ref={layer} style={{ position: 'absolute', left: 0, top: 0, width, height, transformOrigin: `${feet.x}px ${feet.y}px`, pointerEvents: 'none' }}>
            {children}
        </div>
    );
};

export default Breathing;
