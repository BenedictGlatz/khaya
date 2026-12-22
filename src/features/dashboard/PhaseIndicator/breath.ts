import type React from 'react';

// How the chameleon on the branch breathes: slowly up and down, its feet staying on the branch.

/** One breath in and out. */
export const BREATH_MS = 3400;
/** Breathed in, it is this much taller and, so that it does not just grow, a little narrower. */
export const BREATH_TALLER = 1.04;
export const BREATH_NARROWER = 0.99;

/** Props of `Breathing`. */
export interface BreathingProps {
    /** The size of the layer, in points. */
    width: number;
    height: number;
    /** Where on the layer its feet stand: this point does not move. */
    feet: { x: number; y: number };
    children: React.ReactNode;
}
