/**
 * Sugar and fibre as Claude's tools take and return them (#567, ADR 0079). What is missing is
 * unknown, never 0, and whatever Claude sets counts as an estimate, as with vitamins and minerals.
 */
import type { SugarFibre, SugarFibreAmounts, SugarFibreSummary } from '@core/calculations';
import { SUGAR_FIBRE_KEYS } from '@core/constants/sugarFibre';
import type { SugarFibreKey } from '@core/constants/sugarFibre';
import { numberArgument } from './toolInput';
import type { ToolArguments } from './toolInput';

// One decimal is plenty for Claude, and keeps the answers short.
const round = (value: number): number => Math.round(value * 10) / 10;

/**
 * The optional `sugar` and `fibre` of a tool's arguments, as estimates.
 * @param args - The tool's arguments
 * @param max - The most grams of each
 * @returns The given values as a `sugarFibre` field, or nothing when neither is given
 */
export const sugarFibreArgument = (args: ToolArguments, max: number): { sugarFibre?: SugarFibre } => {
    const sugarFibre: SugarFibre = {};
    for (const key of SUGAR_FIBRE_KEYS) {
        if (args[key] === undefined || args[key] === null) continue;
        sugarFibre[key] = { amount: numberArgument(args, key, { min: 0, max }), origin: 'estimate' };
    }
    return Object.keys(sugarFibre).length > 0 ? { sugarFibre } : {};
};

/** Sugar or fibre in an answer. */
export interface SugarFibreForClaude {
    grams: number;
    /** An estimate is part of it. */
    estimated?: true;
    /** A part of the food has no value, so there may be more. */
    incomplete?: true;
}

/**
 * The sugar and fibre of a meal or a dish for Claude.
 * @param amounts - The amounts as calculated
 * @returns `sugar` and `fibre`, each only when something is known
 */
export const sugarFibreForClaude = (amounts: SugarFibreAmounts): Partial<Record<SugarFibreKey, SugarFibreForClaude>> => {
    const shown: Partial<Record<SugarFibreKey, SugarFibreForClaude>> = {};
    for (const key of SUGAR_FIBRE_KEYS) {
        const known = amounts[key];
        if (!known) continue;
        shown[key] = {
            grams: round(known.amount),
            ...(known.hasEstimate ? { estimated: true } : {}),
            ...(known.isComplete ? {} : { incomplete: true }),
        };
    }
    return shown;
};

/**
 * A day's sugar and fibre for Claude.
 * @param summary - The day's sums
 * @returns `sugar` and `fibre`, each only when a meal has a value, with how many meals miss from it
 */
export const daySugarFibreForClaude = ({ sums }: SugarFibreSummary): Partial<Record<SugarFibreKey, SugarFibreForClaude & { mealsWithoutValue?: number }>> => {
    const shown: Partial<Record<SugarFibreKey, SugarFibreForClaude & { mealsWithoutValue?: number }>> = {};
    for (const key of SUGAR_FIBRE_KEYS) {
        const { amount, hasEstimate, mealsWithoutValue } = sums[key];
        if (amount === null) continue;
        shown[key] = {
            grams: round(amount),
            ...(hasEstimate ? { estimated: true } : {}),
            ...(mealsWithoutValue > 0 ? { incomplete: true, mealsWithoutValue } : {}),
        };
    }
    return shown;
};
