import { WHITE } from '@shared/Chameleon';
import { mixColors } from '@theme/colorMix';

// How far each part is mixed towards white or dark.
const WATER_TOP_SHARE = 0.18;
const WATER_BOTTOM_SHARE = 0.12;
const BACK_WAVE_SHARE = 0.45;
const EMPTY_SHARE = 0.82;
const DEEP = '#1E1C18';

/** The colours of the drop's inside. */
export interface WaterColors {
    /** The drop where there is no water. */
    empty: string;
    /** The paler wave behind. */
    back: string;
    /** The water at its surface. */
    top: string;
    /** The water at the bottom. */
    bottom: string;
}

/**
 * The shades of the water, all made from the accent colour.
 * @param color - The accent colour
 * @returns The colours of the drop's inside
 */
export const waterColors = (color: string): WaterColors => ({
    empty: mixColors(color, WHITE, EMPTY_SHARE),
    back: mixColors(color, WHITE, BACK_WAVE_SHARE),
    top: mixColors(color, WHITE, WATER_TOP_SHARE),
    bottom: mixColors(color, DEEP, WATER_BOTTOM_SHARE),
});
