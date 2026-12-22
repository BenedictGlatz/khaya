import type { ChameleonTone } from './chameleonArt';

// Shadows lean towards this cool hue and lights towards warm, as in paint: that keeps the figure
// lively in every accent, where mixing in black would turn it dull.
const COOL_HUE = 220;
const SHADOW_COLOR = '#1F1D1A';
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

interface Hsl {
    hue: number;
    saturation: number;
    lightness: number;
}

const toHsl = (hex: string): Hsl => {
    const channel = (start: number): number => parseInt(hex.slice(start, start + 2), 16) / 255;
    const red = channel(1);
    const green = channel(3);
    const blue = channel(5);
    const highest = Math.max(red, green, blue);
    const lowest = Math.min(red, green, blue);
    const lightness = (highest + lowest) / 2;
    const spread = highest - lowest;
    if (spread === 0) return { hue: 0, saturation: 0, lightness };
    let sector: number;
    if (highest === red) sector = ((green - blue) / spread + 6) % 6;
    else if (highest === green) sector = (blue - red) / spread + 2;
    else sector = (red - green) / spread + 4;
    return { hue: sector * 60, saturation: spread / (1 - Math.abs(2 * lightness - 1)), lightness };
};

const toHex = ({ hue, saturation, lightness }: Hsl): string => {
    const turned = ((hue % 360) + 360) % 360;
    const reach = saturation * Math.min(lightness, 1 - lightness);
    const channel = (offset: number): string => {
        const place = (offset + turned / 30) % 12;
        const value = lightness - reach * Math.max(-1, Math.min(place - 3, 9 - place, 1));
        return Math.round(255 * value).toString(16).padStart(2, '0');
    };
    return `#${channel(0)}${channel(8)}${channel(4)}`;
};

/**
 * The colours the chameleon is painted in, all worked out from its skin.
 * @param skin - The skin as #RRGGBB: the accent
 * @param mark - The colour of the marks around it (the Zs of its sleep), which must show on the page's own theme
 * @returns A colour for every tone of the drawing; every tone is the skin itself when it is not #RRGGBB
 */
export const chameleonTones = (skin: string, mark: string = SHADOW_COLOR): Record<ChameleonTone, string> => {
    if (!HEX_COLOR.test(skin)) {
        return { main: skin, shade: skin, dark: skin, deep: skin, eye: '#FFFFFF', ink: SHADOW_COLOR, shadow: SHADOW_COLOR, mark };
    }
    const { hue, saturation, lightness } = toHsl(skin);
    // The way round to the cool hue, the short way.
    const toCool = ((((COOL_HUE - hue + 180) % 360) + 360) % 360) - 180;
    return {
        main: skin,
        shade: toHex({ hue: hue + toCool * 0.07, saturation: saturation * 0.78, lightness: lightness * 0.86 }),
        dark: toHex({ hue: hue + toCool * 0.16, saturation: saturation * 0.62, lightness: lightness * 0.66 }),
        deep: toHex({ hue: hue + toCool * 0.2, saturation: saturation * 0.6, lightness: lightness * 0.42 }),
        eye: toHex({ hue: hue - 6, saturation: saturation * 0.75, lightness: 0.87 }),
        ink: toHex({ hue: hue + toCool * 0.25, saturation: 0.32, lightness: 0.11 }),
        shadow: SHADOW_COLOR,
        mark,
    };
};
