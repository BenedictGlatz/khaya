// What the seed choice knows about the three worlds: colours, and where the seed lies in the pictures.
import type { TreeSeed } from '@core/tree';

/** The colours of the choice. Like the worlds of the trees they are the same in light and dark mode. */
export const CHOICE_COLORS = {
    night: '#14130F', text: '#F6F3EC', softText: '#CFC9BC',
    ground: ['#211E19', '#1C1A15', '#181611'],
} as const;

/** One tree's world while its seed is planted. */
export interface SeedWorld {
    sky: string;
    ground: readonly [string, string, string];
    /** Middle and width of the seed in the drawing of the first stage. */
    lies: readonly [x: number, y: number, width: number];
    /** Corner and width of the bare seed within the picture of it on its plate, which is 160 wide. */
    onPlate: readonly [x: number, y: number, width: number];
}

/** The worlds of the three seeds. */
export const SEED_WORLDS: Record<TreeSeed, SeedWorld> = {
    moon: { sky: '#0F141D', ground: ['#2B2E3B', '#222530', '#191C26'], lies: [212, 254, 239], onPlate: [22.74, 24.41, 114.17] },
    curl: { sky: '#1B111C', ground: ['#3C2831', '#2F1D28', '#25171F'], lies: [231, 229, 216], onPlate: [23.14, 23.72, 114.86] },
    lantern: { sky: '#92D5F9', ground: ['#7B5236', '#664229', '#52341F'], lies: [231, 225, 221], onPlate: [18.93, 16.62, 121.62] },
};
