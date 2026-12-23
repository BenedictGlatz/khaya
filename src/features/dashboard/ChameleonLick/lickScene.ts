// Puts the lick together: which kind paints what, when it is over, and what the page does meanwhile.
// Pure arithmetic, so the whole feature can be painted and tested moment by moment without a screen.
import { CUT_ENDS, blackHoleShapes, cutShapes } from './blackHole';
import { breakGlass, glassShapes } from './glass';
import { HIT_AT, STICK_SECONDS, isLickOver, lickShapes } from './lickMotion';
import type { LickColors, LickInput } from './lickMotion';
import type { LickKind } from './lickOdds';
import { SHOW } from './suction';
import type { LickEffect } from './suction';
import type { LickStage, StageShape } from './stage';

/** The colours the scene takes from the theme. */
export interface SceneColors extends LickColors {
    bits: readonly string[];
}

/** One lick, from its start to its end. */
export interface LickScene {
    effect: LickEffect;
    /** The shapes to paint at a moment, back to front. */
    shapesAt: (time: number, input: LickInput) => StageShape[];
    isOverAt: (time: number, input: LickInput) => boolean;
    /** When it lets go by itself. */
    letsGoAt: number;
    /** From when on a touch makes it let go. */
    canLetGoFrom: number;
}

/**
 * Sets up a lick.
 * @param kind - Which one
 * @param stage - Where everything is on the screen
 * @param colors - The user's colours
 * @returns The scene
 */
export const createLickScene = (kind: LickKind, stage: LickStage, colors: SceneColors): LickScene => {
    if (kind === 'blackHole') {
        return {
            effect: 'blackHole', letsGoAt: Infinity, canLetGoFrom: SHOW.isOpen,
            shapesAt: (time, { release }) => (release ? cutShapes(release.at, time - release.at, stage, colors) : blackHoleShapes(time, stage, colors, colors.bits)),
            isOverAt: (time, { release }) => (release ? time > release.at + CUT_ENDS : time > SHOW.ends),
        };
    }
    const timing = { letsGoAt: HIT_AT + STICK_SECONDS, canLetGoFrom: HIT_AT + 0.1 };
    if (kind === 'glass') {
        const shards = breakGlass(stage);
        return {
            ...timing, effect: 'glass',
            shapesAt: (time, input) => {
                const shapes = lickShapes(time, 'splat', input, stage, colors, 1);
                // The pane lies over the page and the chameleon, the tongue in front of the pane.
                const front = shapes.findIndex(({ key }) => /^(film|shadow|band)/.test(key));
                const at = front < 0 ? shapes.length : front;
                return [...shapes.slice(0, at), ...glassShapes(shards, time, input.release, stage), ...shapes.slice(at)];
            },
            isOverAt: (time, input) => isLickOver(time, input.release),
        };
    }
    return {
        ...timing, effect: 'none',
        shapesAt: (time, input) => lickShapes(time, kind, input, stage, colors),
        isOverAt: (time, input) => isLickOver(time, input.release),
    };
};
