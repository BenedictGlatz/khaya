// The colours of the three trees. They belong to the drawings, not to the app's theme: a tree looks
// the same in light and dark mode and with every accent colour.
import type { TreeSeed } from '@core/tree';

/** The colours around a tree: the air, its texts, the water and the light. */
export interface SceneColors {
    air: string;
    text: string;
    softText: string;
    water: string;
    gleam: string;
    shine: string;
    shineRim: string;
    wet: string;
    /** The lowest ground, where a screen is higher than the picture. */
    ground: string;
    /** The three bands of light in which a new world opens, from the outside in. */
    bands: readonly [string, string, string];
}

const CREAM = '#F6F3EC';
const SOFT_CREAM = '#E4DFD4';
const DAY_TEXT = '#0E3158';

/** The colours of each tree's world: night, dusk and day. */
export const SCENE_COLORS: Record<TreeSeed, SceneColors> = {
    moon: {
        air: '#0F141D', text: CREAM, softText: SOFT_CREAM, water: '#8CC4F5', gleam: '#D9EDFF',
        shine: '#8DB7FF', shineRim: 'rgba(141,183,255,.45)', wet: '#5E86C4', ground: '#14171F', bands: ['#1A2842', '#2F4A80', '#86A6E0'],
    },
    curl: {
        air: '#1B111C', text: CREAM, softText: SOFT_CREAM, water: '#9CC6F7', gleam: '#E2EFFF',
        shine: '#FFA9D6', shineRim: 'rgba(255,169,214,.45)', wet: '#8C6C96', ground: '#1D121A', bands: ['#33203A', '#67396A', '#D98DBE'],
    },
    lantern: {
        air: '#4BB2F0', text: DAY_TEXT, softText: DAY_TEXT, water: '#1C74C4', gleam: '#BFE4FF',
        shine: '#FFF4C0', shineRim: 'rgba(255,244,192,.45)', wet: '#33201A', ground: '#462B1B', bands: ['#74C7F6', '#B6E5FC', '#FFF4C0'],
    },
};

/** The text on the dark lower edge of every world. */
export const FOOT_TEXT = CREAM;

/** The colours of the tree while it is made of light and changes, by what they are for. */
export const LIGHT_TONES: Record<TreeSeed, Readonly<Record<string, string>>> = {
    moon: {
        wood: '#E3ECFC', crown: '#94B4E8', crownLight: '#B9D0F6', crownMid: '#7F9FD6', crownTop: '#FFFFFF', leaf: '#C6D8F8', moon: '#F2F7FF',
        backWood: '#AABEE2', backCrown: '#4A669F', backCrownLight: '#5F7FBC', backCrownTop: '#C4D4F2',
        sideWood: '#C4D4F2', sideCrown: '#6787C8', sideCrownLight: '#7C9CD8', sideCrownTop: '#D8E4FA',
    },
    curl: {
        wood: '#FFE8F2', crown: '#EC96C2', crownLight: '#FFC4DF', crownMid: '#F3A9CB', crownDark: '#E28AB8', leaf: '#FFC4DF', shade: '#C98AAC',
        moss: '#F48DB9', star: '#EE6BA3', eye: '#FFF1D6', sky: '#1B111C',
        leftWood: '#D6A0BE', leftCrown: '#A95B88', leftCrownLight: '#C97AA5', rightWood: '#C894B2', rightCrown: '#96507B', rightCrownLight: '#B5689A',
    },
    lantern: {
        wood: '#FFDB78', woodLight: '#FFE59A', woodDark: '#FFCF5E', crown: '#FFC05F', crownLight: '#FFE7AE', crownDark: '#F7AE52',
        leaf: '#FFEDB8', calyx: '#FFD069', shade: '#F2B552', thread: '#F0B04E', light: '#FFFFFF', glow: '#FFAE3A', behind: '#EFA544',
    },
};
