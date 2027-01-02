// What the points pyramid says about a day (#623), out of its full score. Pure: no words, no drawing.
import { MAX_TENTHS_WITHOUT_ENTRIES, TENTHS_PER_POINT } from '@core/constants/dayScore';
import type { ExplainedScore } from '@core/dayPoints';
import { tenthsOf, waterFloor, wholeParts } from '@core/score';
import type { PointsOfMax, ScoreKey, ScorePart } from '@core/score';

/** The layers from the tip down: the wider, the more points they usually have. */
export const LAYER_KEYS = ['contacts', 'sleep', 'food', 'movement'] as const satisfies readonly ScoreKey[];

/** One of {@link LAYER_KEYS}. */
export type LayerKey = (typeof LAYER_KEYS)[number];

/** What an open layer names, each with a word of its own; contacts stand for themselves. */
export const ROW_KEYS = [
    'training', 'steps', 'heart', 'energy', 'water', 'macros', 'micronutrients', 'regularity', 'duration', 'contacts',
] as const satisfies readonly ScoreKey[];

/** One of {@link ROW_KEYS}. */
export type RowKey = (typeof ROW_KEYS)[number];

/** A row of an open layer. */
export interface PyramidRow extends PointsOfMax {
    key: RowKey;
}

/** A layer with whole points, and what it consists of. */
export interface PyramidLayer extends PointsOfMax {
    key: LayerKey;
    rows: PyramidRow[];
}

/** An amount against the one that is asked for. */
export interface AmountOfGoal {
    amount: number;
    goal: number;
}

/** How the water of the foundation stands: glasses against its 1.5 l, or a word where nobody counts them. */
export type FoundationWater = AmountOfGoal | 'notCountedYet' | 'assumed' | 'unknown';

/** Why points do not count, with what the sentence about it needs. Only what matters: smoking takes all, whatever else there is. */
export type PyramidLoss =
    | { cause: 'smoking' }
    | { cause: 'alcoholAll' }
    | { cause: 'alcoholPart'; share: number }
    | { cause: 'water'; missingGlasses: number }
    | { cause: 'waterAndAlcohol'; missingGlasses: number; share: number }
    | { cause: 'noEntry'; most: number };

/** Everything the pyramid shows. */
export interface PyramidDay {
    total: number;
    layers: PyramidLayer[];
    bonus: { hasSauna: boolean; points: number; max: number };
    /** What each block leaves of the points, 0 to 1, and the water in glasses. */
    foundation: { smokeFree: number; alcohol: number; water: number; waterDrunk: FoundationWater };
    loss: PyramidLoss | null;
    /** What was walked, or null where a passive card took the goal as reached. */
    steps: AmountOfGoal | null;
    /** The glasses for the points above the foundation, or null where nobody counts them. */
    water: AmountOfGoal | null;
}

const lossOf = ({ input, score }: ExplainedScore): PyramidLoss | null => {
    const { smokeFree, alcohol, water } = score.foundation;
    if (smokeFree === 0) return { cause: 'smoking' };
    if (alcohol === 0) return { cause: 'alcoholAll' };
    if (water < 1 && input.water !== null) {
        const missingGlasses = waterFloor(input.water.goal) - (input.water.glasses ?? 0);
        return alcohol < 1 ? { cause: 'waterAndAlcohol', missingGlasses, share: alcohol } : { cause: 'water', missingGlasses };
    }
    if (alcohol < 1) return { cause: 'alcoholPart', share: alcohol };
    const reached = tenthsOf(score.parts) + score.bonus.points * TENTHS_PER_POINT;
    return input.hasEntries === false && reached > MAX_TENTHS_WITHOUT_ENTRIES ? { cause: 'noEntry', most: MAX_TENTHS_WITHOUT_ENTRIES / TENTHS_PER_POINT } : null;
};

// Training and steps share a part of their own, which has no name for the user: they stand in its place.
const rowsOf = (layer: ScorePart): PyramidRow[] => {
    const named = (layer.parts.length > 0 ? layer.parts : [layer]).flatMap(part => (part.key === 'activity' ? part.parts : [part]));
    return ROW_KEYS.flatMap((key) => {
        const part = named.find(other => other.key === key && other.isCounted);
        return part ? [{ key, points: part.points, max: part.max }] : [];
    });
};

/**
 * What the pyramid shows of a day. Its whole numbers add up: the rows to their layer, the layers and the bonus to what was earned.
 * @param day - The day's score and what it was worked out from
 * @returns The layers, the bonus and the foundation
 */
export const pyramidDay = (day: ExplainedScore): PyramidDay => {
    const { input, score } = day;
    const counted = LAYER_KEYS.flatMap((key) => {
        const part = score.parts.find(other => other.key === key && other.isCounted);
        return part ? [{ key, part }] : [];
    });
    const whole = wholeParts<PointsOfMax>([...counted.map(({ part: { points, max } }) => ({ points, max })), score.bonus]);
    const nothing = { points: 0, max: 0 };
    const layers = counted.map(({ key, part }, index): PyramidLayer => {
        const { points, max } = whole[index] ?? nothing;
        const rows = rowsOf(part);
        return { key, points, max, rows: wholeParts(rows, { points, max }) };
    });

    const { water, assumed, movement } = input;
    const waterDrunk = (): FoundationWater => {
        if (water === null) return 'notCountedYet';
        if (assumed?.water) return 'assumed';
        return water.glasses === null ? 'unknown' : { amount: water.glasses, goal: waterFloor(water.goal) };
    };
    return {
        total: score.total,
        layers,
        bonus: { hasSauna: input.hasSauna, points: whole[whole.length - 1]?.points ?? 0, max: score.bonus.max },
        foundation: { ...score.foundation, waterDrunk: waterDrunk() },
        loss: lossOf(day),
        steps: assumed?.steps ? null : { amount: movement.steps.steps, goal: movement.stepsGoal },
        water: water === null || water.glasses === null || assumed?.water ? null : { amount: water.glasses, goal: water.goal },
    };
};
