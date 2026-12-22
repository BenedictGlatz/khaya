/**
 * Claude draws dish pictures (#288, ADR 0025). A picture is a short SVG on the
 * dish record, so it syncs and is backed up like any other field: no image
 * service, no file store. Claude reads the house style first
 * (get_dish_image_style), then sets a picture, which the shared validator
 * checks and rewrites before it is stored; a refused picture comes back with
 * every problem named, so Claude can fix it and try again.
 */
import { DISH_IMAGE_PALETTE } from '@core/constants/dishImagePalette';
import { DISH_IMAGE_REFERENCES, DISH_IMAGE_STYLE_RULES, DISH_IMAGE_STYLE_SUMMARY, validateDishImage, DISH_IMAGE_MAX_LENGTH } from '@core/dishImage';
import type { Dish } from '@core/storage/types';
import { loadDishes } from './readTools';
import { numberArgument, ToolInputError } from './toolInput';
import type { ToolArguments } from './toolInput';
import type { Tool } from './toolSchemas';
import { DATA_KEYS, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';

// The highest id a dish can have (ids are creation times in milliseconds).
const MAX_ID = Number.MAX_SAFE_INTEGER;

/**
 * get_dish_image_style: the style rules, the palette and the reference pictures.
 * @returns What Claude needs to draw in the house style
 */
export const getDishImageStyle = async (): Promise<unknown> => ({
    rules: DISH_IMAGE_STYLE_RULES,
    palette: Object.entries(DISH_IMAGE_PALETTE).map(([color, use]) => ({ color, use })),
    references: DISH_IMAGE_REFERENCES,
});

// The dish an argument names, or an error pointing at list_dishes.
const dishOf = async (context: ToolContext, args: ToolArguments): Promise<Dish> => {
    const id = numberArgument(args, 'dishId', { min: 1, max: MAX_ID });
    const dish = (await loadDishes(context)).find(candidate => candidate.id === id);
    if (!dish) throw new ToolInputError(`No dish has the id ${id}. list_dishes shows the dishes there are.`);
    return dish;
};

// Stores a dish with changed pictures, as a changed record every device picks up.
const savePictures = async (context: ToolContext, dish: Dish, pictures: Partial<Pick<Dish, 'image' | 'pendingImage'>>): Promise<void> => {
    const changed: Dish = { ...dish, ...pictures, updatedAt: new Date(context.now()).toISOString() };
    await writeParts(context, DATA_KEYS.dishes, new Map([[String(dish.id), changed]]));
};

/**
 * set_dish_image: checks a picture and stores it on the dish, rewritten, as one that waits: the
 * app shows it beside the old one, and only the user's yes there puts it in place (#290).
 * @param context - Who is asking
 * @param args - `dishId` and `svg`
 * @returns The stored picture, or the problems found and nothing stored
 */
export const setDishImage = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const svg = args.svg;
    if (typeof svg !== 'string' || svg.trim() === '') throw new ToolInputError('"svg" must be the picture as SVG text.');
    const dish = await dishOf(context, args);
    const check = validateDishImage(svg);
    if (!check.ok) return { saved: false, dishId: dish.id, errors: check.errors };
    await savePictures(context, dish, { pendingImage: check.svg });
    return { saved: true, waitsForUser: true, dishId: dish.id, name: dish.name, svg: check.svg };
};

/**
 * clear_dish_image: removes a dish's picture, and one still waiting; the app shows its placeholder again.
 * @param context - Who is asking
 * @param args - `dishId`
 * @returns Which dish lost its picture
 */
export const clearDishImage = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const dish = await dishOf(context, args);
    await savePictures(context, dish, { image: null, pendingImage: null });
    return { cleared: true, dishId: dish.id, name: dish.name };
};

/** The tools of dish pictures. */
export const DISH_IMAGE_TOOLS: readonly Tool[] = [
    {
        name: 'get_dish_image_style',
        title: 'Dish picture style',
        description: 'The house style of dish pictures: rules, the colour palette and four reference SVGs. '
            + 'Read it before drawing a picture with set_dish_image.',
        inputSchema: { type: 'object', properties: {}, additionalProperties: false },
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
        run: getDishImageStyle,
    },
    {
        name: 'set_dish_image',
        title: 'Draw a dish picture',
        description: `Draws a small SVG picture for a dish. The user sees it at the top of Dishes in the app and takes or discards it there; until then the old picture stays. ${DISH_IMAGE_STYLE_SUMMARY} `
            + 'Call get_dish_image_style first and match the references. A refused picture returns errors and is not stored: '
            + 'fix them and call again. Only draw when the user asks for a picture.',
        inputSchema: {
            type: 'object',
            properties: {
                dishId: { type: 'integer', minimum: 1 },
                svg: { type: 'string', maxLength: DISH_IMAGE_MAX_LENGTH, description: 'The picture: <svg viewBox="0 0 48 48">…</svg>.' },
            },
            required: ['dishId', 'svg'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
        run: setDishImage,
    },
    {
        name: 'clear_dish_image',
        title: 'Remove a dish picture',
        description: 'Removes the picture of a dish, and a new one still waiting for the user; the app shows its placeholder again.',
        inputSchema: {
            type: 'object',
            properties: { dishId: { type: 'integer', minimum: 1 } },
            required: ['dishId'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
        run: clearDishImage,
    },
];
