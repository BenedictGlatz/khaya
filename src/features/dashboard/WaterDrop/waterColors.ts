import { WHITE, chameleonTones } from '@shared/Chameleon';
import { mixColors } from '@theme/colorMix';

// How much of the accent the empty drop takes over the surface it lies on: enough for its pale eyes to
// stand out on a white card, little enough for the water to stand out on a dark one.
const EMPTY_SHARE = 0.4;
// Its eyes are whiter than the chameleon's, so that they also show on the pale empty drop of light mode.
const EYE_WHITER = 0.65;

/** The colours of the drop's inside. */
export interface WaterColors {
    /** The drop where there is no water. */
    empty: string;
    /** The darker wave behind. */
    back: string;
    /** The water. */
    water: string;
}

/**
 * The shades of the water: flat, and the same ones as the chameleon's skin and leaf.
 * @param color - The accent colour
 * @param background - The colour of the surface the drop lies on
 * @returns The colours of the drop's inside
 */
export const waterColors = (color: string, background: string): WaterColors => {
    const tones = chameleonTones(color);
    return { empty: mixColors(background, color, EMPTY_SHARE), back: tones.shade, water: tones.main };
};

/**
 * The white of the drop's eyes.
 * @param color - The accent colour
 * @returns The colour
 */
export const eyeWhite = (color: string): string => mixColors(chameleonTones(color).eye, WHITE, EYE_WHITER);
