// How high the tree is and which of its nine stages that makes (#563, ADR 0075). Heights are whole
// centimetres: adding them up never drifts, as metres with decimals would.

/** The three seeds. They are equal; only their looks differ. */
export const TREE_SEEDS = ['moon', 'curl', 'lantern'] as const;
/** One of the three seeds, and the tree that grows out of it. */
export type TreeSeed = (typeof TREE_SEEDS)[number];

const CM_PER_METRE = 100;
const POINTS_PER_METRE = 100;
/** The most points one day can give. */
export const MAX_POINTS_PER_DAY = 100;

/** The stages from the seed to 50 years, with the height each begins at. */
export const TREE_STAGES = [
    { name: 'seed', fromCm: 0 },
    { name: 'sprout', fromCm: 75 },
    { name: 'seedling', fromCm: 500 },
    { name: 'sapling', fromCm: 2_100 },
    { name: 'youngTree', fromCm: 4_700 },
    { name: 'year1', fromCm: 27_400 },
    { name: 'years5', fromCm: 137_000 },
    { name: 'years20', fromCm: 547_900 },
    { name: 'years50', fromCm: 1_369_700 },
] as const;

/** A stage's name, the key of its texts. */
export type TreeStageName = (typeof TREE_STAGES)[number]['name'];

/** The number of the last stage; the first is 1. */
export const LAST_STAGE = TREE_STAGES.length;

/**
 * The stage a height belongs to.
 * @param heightCm - The tree's height in centimetres
 * @returns The stage's number, 1 (seed) to 9 (50 years)
 */
export const stageAt = (heightCm: number): number => {
    let stage = 1;
    TREE_STAGES.forEach(({ fromCm }, index) => {
        if (heightCm >= fromCm) stage = index + 1;
    });
    return stage;
};

/**
 * A stage's name.
 * @param stage - Its number, 1 to 9
 * @returns The name, the key of its texts
 */
export const stageName = (stage: number): TreeStageName => (TREE_STAGES[stage - 1] ?? TREE_STAGES[0]).name;

/**
 * How far the tree is on its way through its stage.
 * @param heightCm - The tree's height in centimetres
 * @returns 0 at the stage's beginning, close to 1 just before the next; always 1 in the last stage, which has no end
 */
export const progressInStage = (heightCm: number): number => {
    const stage = stageAt(heightCm);
    const next = TREE_STAGES[stage];
    if (!next) return 1;
    const from = TREE_STAGES[stage - 1]?.fromCm ?? 0;
    return (heightCm - from) / (next.fromCm - from);
};

/**
 * How much the tree grows for points: 100 points are one metre.
 * @param points - Points poured on the tree; negative ones count as none, for the tree never shrinks
 * @returns The growth in whole centimetres
 */
export const cmFromPoints = (points: number): number => Math.max(0, Math.round((points * CM_PER_METRE) / POINTS_PER_METRE));

/**
 * A height in metres, for showing it.
 * @param heightCm - The height in centimetres
 * @returns The same in metres
 */
export const metresFromCm = (heightCm: number): number => heightCm / CM_PER_METRE;

/**
 * A height as text, with two decimals and the language's own signs: 1.370,00 or 1,370.00.
 * @param heightCm - The height in centimetres; a part of one while the number counts up
 * @param language - The app's language
 * @returns The metres, without the unit
 */
export const formatMetres = (heightCm: number, language: string): string => {
    const [whole = '0', decimals = '00'] = metresFromCm(heightCm).toFixed(2).split('.');
    const [groupSign, decimalSign] = language.startsWith('de') ? ['.', ','] : [',', '.'];
    return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, groupSign)}${decimalSign}${decimals}`;
};
