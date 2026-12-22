import React, { useId } from 'react';
import type { ReactElement } from 'react';
import { useReducedMotion } from '@shared/useReducedMotion';
import { BACK_WAVE_MS, DROP, FRONT_WAVE_MS, LEVEL_MS, WAVE, WAVE_LENGTH, levelY } from './dropShape';
import type { DropWaterProps } from './DropWater';
import { waterColors } from './waterColors';

/**
 * The inside of the drop with its water (web), part of the drop's one SVG, which clips the waves to its shape.
 * Moving the waves as views of their own, as on native, let the iPhone lift them in front of the
 * drop (#374); inside one drawing they cannot leave it. The browser runs the movement itself, so a
 * resting Start page runs no JavaScript for it.
 * @param props - Component props, see {@link DropWaterProps}
 * @returns The drop's inside
 */
const DropWater = ({ fill, color, background }: Omit<DropWaterProps, 'width'>): ReactElement => {
    const reducedMotion = useReducedMotion();
    const shades = waterColors(color, background);
    // Ids count for the whole page, so each drop has its own; colons would not work in url(#…).
    const id = useId().replace(/[^a-zA-Z0-9]/g, '');
    const clipId = `drop-clip-${id}`;
    const drift = (from: number, to: number, periodMs: number): ReactElement | null => (reducedMotion ? null : (
        <animateTransform attributeName="transform" type="translate" from={`${from} 0`} to={`${to} 0`} dur={`${periodMs}ms`} repeatCount="indefinite" />
    ));

    return (
        <>
            <defs>
                <clipPath id={clipId}><path d={DROP} /></clipPath>
            </defs>
            <g clipPath={`url(#${clipId})`}>
                <path d={DROP} fill={shades.empty} />
                <g
                    data-testid="water-level"
                    style={{ transform: `translateY(${levelY(fill)}px)`, transition: reducedMotion ? undefined : `transform ${LEVEL_MS}ms ease-out` }}
                >
                    {/* The back wave drifts right, the front wave left, each by one wavelength over and over. */}
                    <g transform={`translate(${-WAVE_LENGTH} 0)`}>
                        {drift(-WAVE_LENGTH, 0, BACK_WAVE_MS)}
                        <path d={WAVE} fill={shades.back} />
                    </g>
                    <g>
                        {drift(0, -WAVE_LENGTH, FRONT_WAVE_MS)}
                        <path d={WAVE} fill={shades.water} />
                    </g>
                </g>
            </g>
        </>
    );
};

export default DropWater;
