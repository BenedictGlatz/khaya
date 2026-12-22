import React, { useId } from 'react';
import type { ReactElement } from 'react';
import { useReducedMotion } from '@shared/useReducedMotion';
import { BACK_WAVE_MS, DROP, FRONT_WAVE_MS, LEVEL_MS, VIEW_HEIGHT, VIEW_WIDTH, WAVE, WAVE_LENGTH, levelY } from './dropShape';
import type { DropWaterProps } from './DropWater';
import { waterColors } from './waterColors';

/**
 * The inside of the drop with its water (web), one SVG that clips the waves to the drop's shape.
 * Moving the waves as views of their own, as on native, let the iPhone lift them in front of the
 * drop (#374); inside one drawing they cannot leave it. The browser runs the movement itself, so a
 * resting Start page runs no JavaScript for it.
 * @param props - Component props, see {@link DropWaterProps}
 * @returns The drop's inside
 */
const DropWater = ({ fill, color, width }: DropWaterProps): ReactElement => {
    const reducedMotion = useReducedMotion();
    const shades = waterColors(color);
    // Ids count for the whole page, so each drop has its own; colons would not work in url(#…).
    const id = useId().replace(/[^a-zA-Z0-9]/g, '');
    const clipId = `drop-clip-${id}`;
    const waterId = `drop-water-${id}`;
    const drift = (from: number, to: number, periodMs: number): ReactElement | null => (reducedMotion ? null : (
        <animateTransform attributeName="transform" type="translate" from={`${from} 0`} to={`${to} 0`} dur={`${periodMs}ms`} repeatCount="indefinite" />
    ));

    return (
        <svg width={width} height={(VIEW_HEIGHT * width) / VIEW_WIDTH} viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} style={{ display: 'block' }} aria-hidden>
            <defs>
                <clipPath id={clipId}><path d={DROP} /></clipPath>
                <linearGradient id={waterId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor={shades.top} />
                    <stop offset="1" stopColor={shades.bottom} />
                </linearGradient>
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
                        <path d={WAVE} fill={`url(#${waterId})`} />
                    </g>
                </g>
            </g>
        </svg>
    );
};

export default DropWater;
