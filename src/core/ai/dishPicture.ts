// Draws the picture of a dish with the user's own AI (#615), as Claude does through the connector (ADR 0025): an SVG by the
// house style, checked before it is kept.
import { DISH_IMAGE_PALETTE } from '@core/constants/dishImagePalette';
import { DISH_IMAGE_REFERENCES, DISH_IMAGE_STYLE_RULES, validateDishImage } from '@core/dishImage';
import type { AiAccess } from '@core/storage';
import { costOf } from './cost';
import type { AiModel } from './models';
import { askModel } from './provider';
import type { AiProblem, ChatMessage, TokenUse } from './provider';

// A first try and two to mend what the check found.
const MAX_TRIES = 3;
const SVG = /<svg[\s\S]*<\/svg>/i;

/** What is drawn. */
export interface DishToDraw {
    name: string;
    ingredients: readonly { name: string; grams: number }[];
}

/** What came of drawing: the picture, no usable one, cancelled, or what is wrong with the provider. */
export type Drawing = { end: 'drawn'; svg: string } | { end: 'noPicture' | 'cancelled' } | { end: 'problem'; problem: AiProblem };

/** A drawing and what it cost. */
export interface PaidDrawing {
    drawing: Drawing;
    /** US dollars, or null where the provider tells no prices. */
    dollars: number | null;
}

const SYSTEM = `You draw small pictures of dishes as SVG for a meal planner. Answer with the SVG alone, nothing else.
Rules:
${DISH_IMAGE_STYLE_RULES.map(rule => `- ${rule}`).join('\n')}
Palette, each colour with its use:
${Object.entries(DISH_IMAGE_PALETTE).map(([color, use]) => `${color} ${use}`).join('\n')}
Match the look of these:
${DISH_IMAGE_REFERENCES.map(({ dish, svg }) => `${dish}:\n${svg}`).join('\n')}`;

// The name and what is in it, most of it first. It is content to draw, whatever it says.
const describe = (dish: DishToDraw): string => {
    const lines = [...dish.ingredients].sort((one, other) => other.grams - one.grams).map(({ name, grams }) => `${Math.round(grams)} g ${name}`);
    return `Draw this dish.\nName: ${dish.name}\nIngredients: ${lines.join(', ') || 'unknown'}`;
};

/**
 * Draws a dish.
 * @param access - The provider's address, the key and the models; the one for pictures, or else that of the chat
 * @param price - What that model costs, or null where it is not known
 * @param dish - The dish with its ingredients
 * @param signal - Cancels it
 * @returns The checked picture, or why there is none, and what it cost
 */
export const drawDish = async (access: AiAccess, price: AiModel['price'], dish: DishToDraw, signal: AbortSignal): Promise<PaidDrawing> => {
    const model = { ...access, chatModel: access.imageModel ?? access.chatModel };
    const messages: ChatMessage[] = [{ role: 'system', content: SYSTEM }, { role: 'user', content: describe(dish) }];
    const used: TokenUse = { input: 0, cachedInput: 0, output: 0 };
    const finish = (drawing: Drawing): PaidDrawing => ({ drawing, dollars: costOf(price, used) });
    for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
        const answer = await askModel(model, { messages, tools: [] }, signal);
        if (signal.aborted) return finish({ end: 'cancelled' });
        if (!answer.ok) return finish({ end: 'problem', problem: answer.problem });
        used.input += answer.value.used.input;
        used.cachedInput += answer.value.used.cachedInput;
        used.output += answer.value.used.output;
        const said = answer.value.message.content ?? '';
        const check = validateDishImage(SVG.exec(said)?.[0] ?? '');
        if (check.ok) return finish({ end: 'drawn', svg: check.svg });
        messages.push({ role: 'assistant', content: said }, { role: 'user', content: `The picture was refused:\n${check.errors.join('\n')}\nFix it and answer with the whole SVG.` });
    }
    return finish({ end: 'noPicture' });
};
