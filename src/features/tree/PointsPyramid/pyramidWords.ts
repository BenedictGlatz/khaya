// What the pyramid's parts are called and say (#623). Pure: it gets the translation handed in.
import type { PointsOfMax } from '@core/score';
import { formatLitres } from '@core/utils/water';
import type { TranslateFunction } from '@i18n/useTranslations';
import type { DrawerRow } from './PyramidDrawer';
import type { FoundationBlock } from './PyramidFoundation';
import type strings from './PointsPyramid.i18n';
import type { AmountOfGoal, PyramidDay, PyramidLayer } from './pyramidDay';

const PERCENT = 100;

/** Translates one of the pyramid's texts. */
export type Say = TranslateFunction<keyof typeof strings.en>;

const shareOf = ({ points, max }: PointsOfMax): number => (max > 0 ? points / max : 0);
const percentOf = (share: number): number => Math.round(share * PERCENT);

/**
 * How much of an amount was reached, in words: 32 of 40.
 * @param say - Translates
 * @param part - Its points and the most of them
 * @returns The words
 */
export const pointsText = (say: Say, { points, max }: PointsOfMax): string => say('ofMax', { points, max });

/**
 * The rows of an open layer.
 * @param say - Translates
 * @param language - The language whose numbers to use
 * @param day - The day
 * @param layer - The layer
 * @returns Its rows. Contacts are a yes or a no, and beside steps and water stands how much it was
 */
export const drawerRows = (say: Say, language: string, { steps, water }: PyramidDay, layer: PyramidLayer): DrawerRow[] => {
    const whole = (value: number): string => value.toLocaleString(language);
    const litres = ({ amount, goal }: AmountOfGoal): string => say('litres', { amount: formatLitres(amount, language), goal: formatLitres(goal, language) });
    return layer.rows.map((row): DrawerRow => {
        const share = shareOf(row);
        if (row.key === 'contacts') return { key: row.key, name: say('company'), value: say(share > 0 ? 'yes' : 'no'), share };
        const said = { key: row.key, name: say(row.key), value: pointsText(say, row), share };
        if (row.key === 'steps') return { ...said, note: steps ? say('ofMax', { points: whole(steps.amount), max: whole(steps.goal) }) : say('byItself') };
        if (row.key === 'water') return { ...said, note: water ? litres(water) : say('byItself') };
        return said;
    });
};

/**
 * The blocks of the foundation.
 * @param say - Translates
 * @param language - The language whose numbers to use
 * @param day - The day
 * @returns Smoke-free, alcohol and water, each with how it stands
 */
export const foundationBlocks = (say: Say, language: string, { foundation }: PyramidDay): FoundationBlock[] => {
    const { smokeFree, alcohol, water, waterDrunk } = foundation;
    const alcoholNote = (): string => {
        if (alcohol >= 1) return say('alcoholLittle');
        return alcohol > 0 ? say('alcoholPart', { percent: percentOf(alcohol) }) : say('alcoholTooMuch');
    };
    const waterNote = (): string => {
        if (waterDrunk === 'unknown') return say('waterUnknown');
        if (typeof waterDrunk === 'string') return say('waterReached');
        return say('litres', { amount: formatLitres(waterDrunk.amount, language), goal: formatLitres(waterDrunk.goal, language) });
    };
    return [
        { key: 'smokeFree', name: say('smokeFree'), note: say(smokeFree >= 1 ? 'smokeFreeYes' : 'smokeFreeNo'), share: smokeFree },
        { key: 'alcohol', name: say('alcohol'), note: alcoholNote(), share: alcohol },
        { key: 'water', name: say('water'), note: waterNote(), share: water },
    ];
};

/**
 * Why points do not count, in one line.
 * @param say - Translates
 * @param language - The language whose numbers to use
 * @param day - The day
 * @returns The line, or null when all count
 */
export const lossText = (say: Say, language: string, { loss }: PyramidDay): string | null => {
    switch (loss?.cause) {
        case 'smoking': return say('lossSmoking');
        case 'alcoholAll': return say('lossAlcoholAll');
        case 'alcoholPart': return say('lossAlcoholPart', { percent: percentOf(loss.share) });
        case 'water': return say('lossWater', { litres: formatLitres(loss.missingGlasses, language) });
        case 'waterAndAlcohol': return say('lossWaterAndAlcohol', { litres: formatLitres(loss.missingGlasses, language), percent: percentOf(loss.share) });
        case 'noEntry': return say('lossNoEntry', { most: loss.most });
        default: return null;
    }
};

/** What the tip says. */
export interface BonusWords {
    /** +5, or what a sauna could give; null when it filled nothing up. */
    figure: string | null;
    label: string;
}

/**
 * What the tip says about the bonus.
 * @param say - Translates
 * @param day - The day
 * @returns The figure, and the words for a screen reader
 */
export const bonusWords = (say: Say, { bonus: { hasSauna, points, max } }: PyramidDay): BonusWords => (hasSauna
    ? { figure: points > 0 ? say('bonus', { points }) : null, label: say('bonusLabel', { points, max }) }
    : { figure: say('bonusUpTo', { max }), label: say('bonusOpenLabel', { max }) });
