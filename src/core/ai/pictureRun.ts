// Draws the pictures of some dishes, one after the other (#615). It goes on while the user walks through the app, and ends with it.
// Each picture waits for the user's yes, as one Claude drew (#290).
import { createLogger } from '@core/logger';
import { getDishById, loadAiSettings, loadAllIngredients, updateDish } from '@core/storage';
import type { AiModel } from './models';
import type { AiProblem } from './provider';
import { drawDish } from './dishPicture';
import { fetchModels } from './provider';
import { countTurn } from './spending';

const logger = createLogger('pictureRun');

/** How a run stands. */
export interface PictureRun {
    isRunning: boolean;
    /** The dish being drawn, or null. */
    dishId: number | null;
    /** How many dishes are finished, with a picture or without one. */
    done: number;
    total: number;
    /** How many pictures wait for the user because of it. */
    drawn: number;
    /** What ended it early, or null. */
    problem: AiProblem | null;
}

/** Before the first run. */
export const NO_PICTURE_RUN: PictureRun = { isRunning: false, dishId: null, done: 0, total: 0, drawn: 0, problem: null };

let run = NO_PICTURE_RUN;
let stop: AbortController | null = null;
const listeners = new Set<(run: PictureRun) => void>();
const change = (changes: Partial<PictureRun>): void => {
    run = { ...run, ...changes };
    listeners.forEach(listener => listener(run));
};

/**
 * How the run stands now.
 * @returns The run
 */
export const pictureRun = (): PictureRun => run;

/**
 * Tells when the run gets on.
 * @param listener - Called with how it stands
 * @returns A function that stops telling
 */
export const onPictureRunChange = (listener: (run: PictureRun) => void): (() => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

/**
 * Ends the run; the pictures drawn so far stay.
 * @returns Nothing
 */
export const stopPictureRun = (): void => stop?.abort();

// The pictures of a dish are all that changes: it is read again, as the user may have changed it meanwhile.
const keepPicture = async (dishId: number, svg: string): Promise<boolean> => {
    const dish = await getDishById(dishId);
    if (!dish) return false;
    const { name, servings, ingredients } = dish;
    return updateDish(dishId, { name, servings, ingredients, pendingImage: svg });
};

const drawOne = async (dishId: number, price: AiModel['price'], signal: AbortSignal): Promise<AiProblem | 'cancelled' | null> => {
    const [dish, settings, ingredients] = await Promise.all([getDishById(dishId), loadAiSettings(), loadAllIngredients()]);
    if (!dish) return null;
    const names = new Map(ingredients.map(({ id, name }) => [id, name]));
    const toDraw = { name: dish.name, ingredients: dish.ingredients.flatMap(({ ingredientId, grams }) => { const name = names.get(ingredientId); return name ? [{ name, grams }] : []; }) };
    const { drawing, dollars } = await drawDish(settings.access[settings.provider], price, toDraw, signal);
    // The limit is the chameleon's to tell, after its next answer.
    await countTurn(dollars);
    if (drawing.end === 'problem') return drawing.problem;
    if (drawing.end === 'cancelled') return 'cancelled';
    if (drawing.end === 'drawn' && await keepPicture(dishId, drawing.svg)) change({ drawn: run.drawn + 1 });
    return null;
};

/**
 * Draws the pictures of some dishes. Does nothing while a run goes on.
 * @param dishIds - The dishes
 * @returns Resolves when it ended
 */
export const startPictureRun = async (dishIds: readonly number[]): Promise<void> => {
    if (run.isRunning || dishIds.length === 0) return;
    const controller = new AbortController();
    stop = controller;
    change({ ...NO_PICTURE_RUN, isRunning: true, total: dishIds.length });
    try {
        const { provider, access } = await loadAiSettings();
        const models = await fetchModels(access[provider]);
        if (!models.ok) return change({ problem: models.problem });
        const chosen = access[provider].imageModel ?? access[provider].chatModel;
        const price = models.value.find(({ id }) => id === chosen)?.price ?? null;
        for (const dishId of dishIds) {
            if (controller.signal.aborted) return;
            change({ dishId });
            const problem = await drawOne(dishId, price, controller.signal);
            if (problem === 'cancelled') return;
            // A busy provider or a key without credit would say the same for the next dish.
            if (problem) return change({ problem });
            change({ done: run.done + 1 });
        }
    } catch (error: unknown) {
        logger.error('Drawing the pictures failed:', error);
    } finally {
        change({ isRunning: false, dishId: null });
    }
};
