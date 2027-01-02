// What tokens cost at a model's listed prices.
import { TOKENS_PER_PRICE } from './models';
import type { AiModel } from './models';
import type { TokenUse } from './provider';

/**
 * What the tokens of some requests cost.
 * @param price - The model's prices, or null where the provider tells none
 * @param used - The tokens; those the provider still had from before cost less where it says so
 * @returns US dollars, or null without prices
 */
export const costOf = (price: AiModel['price'], { input, cachedInput, output }: TokenUse): number | null => {
    if (!price) return null;
    const freshInput = input - cachedInput;
    return (freshInput * price.input + cachedInput * (price.cachedInput ?? price.input) + output * price.output) / TOKENS_PER_PRICE;
};
