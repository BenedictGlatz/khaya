// Watering within a stage: the water falls, a band of light rises through the trunk, and the tree
// stretches by the new centimetres once the light has reached its crown.
import { clamp, mix, part, smooth, spring } from './maths';
import { showGlow, showRings, showSize } from './stageView';
import type { GlowStep, StageView } from './stageView';
import { FALL_SECONDS } from './water';
import type { Water } from './water';

/** What a watering animation needs. */
export interface Watering {
    view: StageView;
    points: number;
    /** The tree's size before and after. */
    from: number;
    to: number;
    /** Counts the height up; 1 is the end. */
    countUp: (share: number) => void;
    /** Shows the growth between two moments. */
    showGrowth: (time: number, from: number, to: number) => void;
}

/** An animation: how long it takes in seconds, and how to draw a moment of it. */
export interface Animation {
    duration: number;
    draw: (time: number) => void;
}

// A narrow band rises in the trunk, brightest at its front, with two weaker steps behind it. In the
// crown only a gentle brightening is left, running outwards.
const risingBand = (view: StageView, share: number, strength: number): GlowStep[] => {
    if (share <= 0 || share >= 1) return [];
    const thickness = mix(0.8, 1.2, strength) * (view.stage > 7 ? 0.72 : 1);
    const front = mix(-0.02, 1.36, share);
    const inCrown = smooth(part(front, view.data.crownAt - 0.04, view.data.crownAt + 0.14));
    const inTrunk = 1 - inCrown;
    const appears = part(share, 0, 0.08);
    const width = mix(0.17, 0.3, inCrown) * thickness;
    return [
        [front - 0.05 * thickness, front, 0.26 * inTrunk * appears],
        [front - 0.105 * thickness, front, 0.2 * inTrunk * appears],
        [front - width, front, mix(0.18, view.seed === 'curl' ? 0.16 : 0.19, inCrown) * appears],
    ];
};

/**
 * The watering of every day.
 * @param watering - What is watered, and by how much
 * @param water - The falling water
 * @returns The animation
 */
export const wateringAnimation = (watering: Watering, water: Water): Animation => {
    const { view, points, from, to } = watering;
    const strength = clamp(points / 100);
    const rises = FALL_SECONDS + 0.12 + water.lastLeaves * 0.35;
    const arrives = rises + mix(0.62, 0.85, strength);
    const duration = arrives + 1.05;
    const stretch = mix(0.012, 0.05, Math.sqrt(strength));
    return {
        duration,
        draw: (time) => {
            water.draw(time);
            showGlow(view, risingBand(view, part(time, rises, arrives + 0.28), strength));
            // It ducks a little while the water comes, then stretches and swings back.
            const growing = part(time, arrives - 0.28, duration);
            const swing = Math.exp(-4.2 * growing) * Math.sin(8.4 * growing) * stretch * 1.5;
            const duck = Math.sin(Math.PI * part(time, FALL_SECONDS, arrives - 0.28)) * stretch * 0.3;
            const size = mix(from, to, spring(growing));
            showSize(view, size, { wide: size * (1 - swing * 0.45 + duck * 0.5), high: size * (1 + swing - duck) });
            showRings(view, part(time, arrives - 0.05, duration), mix(0.6, 1.15, strength));
            watering.countUp(part(time, rises + 0.15, arrives + 0.45));
            watering.showGrowth(time, rises + 0.1, duration);
        },
    };
};

/**
 * Watering for a device that asks for less motion: the tree lights up softly and is a little larger.
 * @param watering - What is watered, and by how much
 * @returns The animation
 */
export const calmWateringAnimation = ({ view, from, to, countUp, showGrowth }: Watering): Animation => ({
    duration: 1.8,
    draw: (time) => {
        showSize(view, mix(from, to, smooth(part(time, 0.2, 0.9))));
        showGlow(view, [[null, null, Math.sin(Math.PI * part(time, 0.1, 1.3)) * 0.3]]);
        countUp(part(time, 0.2, 1));
        showGrowth(time, 0.35, 1.8);
    },
});

/**
 * The tree sways for a moment: the answer to a tap when no water waits.
 * @param view - The stage
 * @param size - The tree's size
 * @returns The animation
 */
export const swayAnimation = (view: StageView, size: number): Animation => {
    const duration = 0.8;
    return {
        duration,
        draw: (time) => {
            const share = time / duration;
            showSize(view, size, { lean: Math.sin(share * Math.PI * 3) * (1 - share) ** 1.5 * 1.5 });
        },
    };
};
