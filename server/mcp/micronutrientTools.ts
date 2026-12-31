/**
 * Claude's side of the vitamins and minerals (#528, ADR 0076) and of sugar and fibre (#567, ADR 0079): reading an
 * ingredient's values, and setting estimates for many ingredients at once.
 * Whatever Claude sets is stored as an estimate, and a value the user typed
 * stays unless they asked for it to be replaced.
 */
import { readMicronutrients, readSugarFibre } from '@core/calculations';
import { GRAMS_PER_100G } from '@core/constants';
import { MICRONUTRIENTS, MICRONUTRIENT_KEYS } from '@core/constants/micronutrients';
import type { MicronutrientKey, MicronutrientUnit } from '@core/constants/micronutrients';
import { SUGAR_FIBRE_KEYS } from '@core/constants/sugarFibre';
import type { SugarFibreKey } from '@core/constants/sugarFibre';
import type { Ingredient } from '@core/storage/types';
import { listIngredients, loadIngredients } from './readTools';
import { ToolInputError, numberArgument, objectListArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import type { Tool } from './toolSchemas';
import { DATA_KEYS, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';

/** The most ingredients one call sets values for. */
export const MAX_MICRONUTRIENT_INGREDIENTS = 50;
// 100 g of an ingredient cannot hold more than 100 g of anything.
const UNITS_PER_GRAM: Record<MicronutrientUnit, number> = { mg: 1000, 'µg': 1_000_000 };
type NutrientKey = SugarFibreKey | MicronutrientKey;
const NUTRIENT_KEYS: readonly NutrientKey[] = [...SUGAR_FIBRE_KEYS, ...MICRONUTRIENT_KEYS];
const isSugarFibre = (key: NutrientKey): key is SugarFibreKey => (SUGAR_FIBRE_KEYS as readonly string[]).includes(key);
const unitOf = (key: NutrientKey): string => (isSugarFibre(key) ? 'g' : MICRONUTRIENTS[key].unit);
const mostPer100g = (key: NutrientKey): number =>
    (isSugarFibre(key) ? GRAMS_PER_100G : GRAMS_PER_100G * UNITS_PER_GRAM[MICRONUTRIENTS[key].unit]);

const isKey = (name: string): name is NutrientKey => (NUTRIENT_KEYS as readonly string[]).includes(name);

// The values of one item: an amount per nutrient, or null to take an estimate away.
const valuesArgument = (item: ToolArguments): Map<NutrientKey, number | null> => {
    const { values } = item;
    if (typeof values !== 'object' || values === null || Array.isArray(values)) {
        throw new ToolInputError('"values" must be an object of nutrients and their amounts in 100 g.');
    }
    const given = values as ToolArguments;
    const amounts = new Map<NutrientKey, number | null>();
    for (const name of Object.keys(given)) {
        if (!isKey(name)) throw new ToolInputError(`"${name}" is not a nutrient of the app. It knows ${NUTRIENT_KEYS.join(', ')}.`);
        amounts.set(name, given[name] === null ? null : numberArgument(given, name, { min: 0, max: mostPer100g(name) }));
    }
    return amounts;
};

/**
 * set_ingredient_micronutrients: estimates of sugar, fibre, vitamins and minerals for some
 * ingredients. Nutrients that are not named stay as they are. All or nothing:
 * an unknown id or a wrong value stops the whole call.
 * @param context - Who is asking
 * @param args - `ingredients` ([{ id, values }]) and `replaceTyped` (also overwrite what the user typed)
 * @returns How many ingredients changed, and the typed values that were kept
 */
export const setIngredientMicronutrients = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const items = objectListArgument(args, 'ingredients', MAX_MICRONUTRIENT_INGREDIENTS).map(item => ({
        id: numberArgument(item, 'id', { min: 1, max: Number.MAX_SAFE_INTEGER }),
        values: valuesArgument(item),
    }));
    const replaceTyped = args.replaceTyped === true;

    const byId = new Map((await loadIngredients(context)).map(ingredient => [ingredient.id, ingredient]));
    const unknown = items.filter(item => !byId.has(item.id)).map(item => item.id);
    if (unknown.length > 0) {
        throw new ToolInputError(`No ingredient has the id ${unknown.join(', ')}. list_ingredients shows the ingredients there are.`);
    }

    const updatedAt = new Date(context.now()).toISOString();
    const changed = new Map<string, Ingredient>();
    const keptTyped: { id: number; name: string; nutrients: NutrientKey[] }[] = [];
    for (const { id, values } of items) {
        // An ingredient named twice goes on from its first change.
        const current = changed.get(String(id)) ?? byId.get(id);
        if (!current) continue;
        const stored = { ...readMicronutrients(current.micronutrients), ...readSugarFibre(current.sugarFibre) };
        const kept: NutrientKey[] = [];
        let hasChange = false;
        for (const [key, amount] of values) {
            const before = stored[key];
            if (before?.origin === 'typed' && !replaceTyped) {
                kept.push(key);
                continue;
            }
            if (amount === null) delete stored[key];
            else stored[key] = { amount, origin: 'estimate' };
            hasChange = true;
        }
        if (kept.length > 0) keptTyped.push({ id, name: current.name, nutrients: kept });
        // Each field picks its own nutrients out of them.
        if (hasChange) changed.set(String(id), { ...current, micronutrients: readMicronutrients(stored), sugarFibre: readSugarFibre(stored), updatedAt });
    }
    if (changed.size > 0) await writeParts(context, DATA_KEYS.ingredients, changed);
    return { changed: changed.size, keptTyped };
};

const VALUE_PROPERTIES = Object.fromEntries(NUTRIENT_KEYS.map(key => [
    key,
    { type: ['number', 'null'], minimum: 0, maximum: mostPer100g(key), description: `${unitOf(key)} in 100 g.` },
]));

/** The list of ingredients, with their vitamins and minerals on request. */
export const LIST_INGREDIENTS: Tool = {
    name: 'list_ingredients',
    title: 'List ingredients',
    description: 'Every ingredient the user has saved, with its id and what 100 g hold, sugar and fibre in g with their `origin`. Needed to add a dish; '
        + 'check here before add_ingredient, so a food is not added twice. With `includeMicronutrients` also the vitamins '
        + 'and minerals: `origin` says whether a value is an estimate or typed by the user, and a nutrient that is missing is unknown, not 0.',
    inputSchema: {
        type: 'object',
        properties: { includeMicronutrients: { type: 'boolean', default: false, description: 'Also return vitamins and minerals.' } },
        additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    run: listIngredients,
};

/** Setting estimates of sugar, fibre, vitamins and minerals. */
export const SET_MICRONUTRIENTS: Tool = {
    name: 'set_ingredient_micronutrients',
    title: 'Estimate sugar, fibre, vitamins and minerals',
    description: 'Stores your estimates of sugar, fibre, vitamins and minerals in 100 g of saved ingredients, many at once; the app marks them '
        + 'as estimates. Go by common food composition data for the food as it is saved (raw or cooked, fortified or not), and by '
        + 'the label for a supplement, converted to 100 g of the product. Leave out every nutrient you cannot estimate well: '
        + 'missing means unknown, while 0 claims there is none. null takes an estimate away. Sugar is all sugar as on a label, so a part of the carbs. Folate is the total in food and the '
        + 'folic acid in a supplement; omega3 is EPA and DHA together, without ALA. Values the user typed are kept and reported in '
        + '`keptTyped`; set `replaceTyped` only when the user explicitly asks to replace them. '
        + 'See what is there first with list_ingredients and `includeMicronutrients`.',
    inputSchema: {
        type: 'object',
        properties: {
            ingredients: {
                type: 'array',
                minItems: 1,
                maxItems: MAX_MICRONUTRIENT_INGREDIENTS,
                items: {
                    type: 'object',
                    properties: {
                        id: { type: 'integer', description: 'An ingredient id from list_ingredients.' },
                        values: { type: 'object', properties: VALUE_PROPERTIES, additionalProperties: false },
                    },
                    required: ['id', 'values'],
                    additionalProperties: false,
                },
            },
            replaceTyped: { type: 'boolean', default: false, description: 'Also replace values the user typed. Only when they asked for it.' },
        },
        required: ['ingredients'],
        additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
    run: setIngredientMicronutrients,
};
