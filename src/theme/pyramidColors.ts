// The colours of the points pyramid (#623): light at the tip, green in the middle, clay and water in the ground. They
// belong to the picture, so the accent the user picks does not change them.

/** A tone for each layer, from the one under the tip to the lowest. */
type LayerTones = readonly [string, string, string, string];

/** The pyramid's colours in one theme. */
export interface PyramidColors {
    /** What a layer reached, what is open, and what was reached but does not count. */
    fill: LayerTones;
    rest: LayerTones;
    dry: LayerTones;
    /** The rows of an open layer: reached, reached without counting, and open. */
    row: string;
    rowDry: string;
    rowRest: string;
    /** Words on a fill; on a rest they are in the theme's text colour. */
    onFill: string;
    /** The tip from top to bottom, and its glow in three rings from the outside. */
    gold: readonly [string, string];
    glow: string;
    glowOpacity: readonly [number, number, number];
    hasStars: boolean;
    /** The blocks of the foundation, what alcohol or smoking took of them, and the words on that. */
    clay: string;
    clayRest: string;
    onClayRest: string;
    water: string;
    /** The water block where there is no water yet, and the gleam on the surface. */
    glass: string;
    gleam: string;
    /** Words on gold, clay and water, and the marks on the badges. */
    onEarth: string;
    /** The badges of the blocks. */
    badge: string;
    badgeOpen: string;
    star: string;
    /** How dark the lower lip of a piece is. */
    lipOpacity: number;
}

const SHARED = { onEarth: '#2A1A0E', badge: '#FFF9EF', badgeOpen: '#F5BC60', star: '#F6F3EC' } as const;

/** In dark mode. */
export const darkPyramid: PyramidColors = {
    ...SHARED,
    fill: ['#DDF59E', '#C3EC68', '#A2D650', '#82BC47'],
    rest: ['#414936', '#3C4431', '#38412D', '#353F2B'],
    dry: ['#C9C7A0', '#B9B78C', '#A8A77C', '#97966D'],
    row: '#A9DB63', rowDry: '#B0AE84', rowRest: '#48543A', onFill: '#172200',
    gold: ['#FDE3AE', '#F3BD60'], glow: '#F9D083', glowOpacity: [0.05, 0.08, 0.13], hasStars: true,
    clay: '#D2A67C', clayRest: '#4A3628', onClayRest: '#F6E9DA',
    water: '#8CC4F5', glass: '#7F95AB', gleam: '#DDF0FF',
    lipOpacity: 0.13,
};

/** In light mode. */
export const lightPyramid: PyramidColors = {
    ...SHARED,
    fill: ['#DDEFAE', '#CBE592', '#B1D47D', '#97C364'],
    rest: ['#F0F1E4', '#EDF0E0', '#EAEEDB', '#E6ECD5'],
    dry: ['#E8E3C6', '#DDD7B4', '#D0C9A3', '#C3BC93'],
    row: '#B9DC8F', rowDry: '#D6D0AB', rowRest: '#F7F9EE', onFill: '#29380B',
    gold: ['#FBDF9C', '#F3BE5E'], glow: '#F9D88F', glowOpacity: [0.1, 0.14, 0.22], hasStars: false,
    clay: '#DDB48C', clayRest: '#F1E3D3', onClayRest: '#4A3628',
    water: '#A9D3F8', glass: '#E3EAF0', gleam: '#FFFFFF',
    lipOpacity: 0.07,
};
