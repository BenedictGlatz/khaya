/**
 * The MCP tools for store sections: the numbered aisles of the user's store
 * that the shopping list is grouped and ordered by. Claude can see them with
 * their ingredients, file ingredients under them, and rename, add, reorder and
 * remove them. The names are one synced setting record; an ingredient names
 * its section by number in its `storeSection`, so renumbering the sections
 * moves the ingredients' numbers along, as the app does.
 */
import type { Ingredient, SectionNames } from '@core/storage/types';
import { loadIngredients } from './readTools';
import { ToolInputError, numberArgument, objectListArgument, textArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import type { Tool } from './toolSchemas';
import { DATA_KEYS, WHOLE_ENTRY, readParts, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';

/** The synced setting record holding the section names, keyed by number. */
export const SECTION_NAMES_KEY = '@fit_fuel_setting_section_names';
/** The most sections there may be. */
export const MAX_SECTIONS = 50;
/** The longest section name. */
export const MAX_SECTION_NAME_LENGTH = 60;
// The most ingredients filed in one call.
const MAX_ASSIGNMENTS = 500;
// What the app shows before the user named any section.
const DEFAULT_SECTION_COUNT = 5;

const byNumber = (a: string, b: string): number => Number(a) - Number(b);

/**
 * The section names, as the app shows them: the stored ones, or the five
 * unnamed defaults the app starts with.
 * @param context - Who is asking
 * @returns Number → name
 */
export const loadSectionNames = async (context: ToolContext): Promise<SectionNames> => {
    const stored = (await readParts(context, SECTION_NAMES_KEY)).get(WHOLE_ENTRY);
    if (typeof stored === 'object' && stored !== null && !Array.isArray(stored)) {
        const names: SectionNames = {};
        for (const [key, name] of Object.entries(stored)) {
            if (typeof name === 'string') names[key] = name;
        }
        return names;
    }
    const defaults: SectionNames = {};
    for (let number = 1; number <= DEFAULT_SECTION_COUNT; number++) defaults[String(number)] = `Section ${number}`;
    return defaults;
};

/**
 * list_store_sections: the sections in the store's order, each with the
 * ingredients filed under it, and the ingredients in none.
 * @param context - Who is asking
 * @returns The sections for Claude
 */
export const listStoreSections = async (context: ToolContext): Promise<unknown> => {
    const [names, ingredients] = await Promise.all([loadSectionNames(context), loadIngredients(context)]);
    const sections = Object.keys(names).sort(byNumber).map(key => ({
        section: Number(key),
        name: names[key],
        ingredients: ingredients.filter(item => item.storeSection === key).map(item => ({ id: item.id, name: item.name })),
    }));
    const unsorted = ingredients
        .filter(item => !item.storeSection || names[item.storeSection] === undefined)
        .map(item => ({ id: item.id, name: item.name }));
    return { sections, unsorted };
};

// Saves the ingredients whose section changed.
const saveIngredients = async (context: ToolContext, changed: Ingredient[]): Promise<void> => {
    if (changed.length === 0) return;
    const updatedAt = new Date(context.now()).toISOString();
    await writeParts(context, DATA_KEYS.ingredients, new Map(changed.map(item => [String(item.id), { ...item, updatedAt }])));
};

/**
 * set_ingredient_sections: files ingredients under sections (0: none).
 * @param context - Who is asking
 * @param args - `assignments`: [{ ingredientId, section }]
 * @returns How many ingredients changed
 */
export const setIngredientSections = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const assignments = objectListArgument(args, 'assignments', MAX_ASSIGNMENTS);
    if (assignments.length === 0) throw new ToolInputError('"assignments" must name at least one ingredient.');
    const [names, ingredients] = await Promise.all([loadSectionNames(context), loadIngredients(context)]);
    const byId = new Map(ingredients.map(item => [item.id, item]));

    const changed = new Map<number, Ingredient>();
    for (const assignment of assignments) {
        const ingredientId = numberArgument(assignment, 'ingredientId', { min: 1, max: Number.MAX_SAFE_INTEGER });
        const section = numberArgument(assignment, 'section', { min: 0, max: MAX_SECTIONS * 1000 });
        const ingredient = changed.get(ingredientId) ?? byId.get(ingredientId);
        if (!ingredient) throw new ToolInputError(`No ingredient has the id ${ingredientId}. list_ingredients shows them.`);
        const storeSection = section === 0 ? null : String(section);
        if (storeSection !== null && names[storeSection] === undefined) {
            throw new ToolInputError(`There is no section ${section}. list_store_sections shows them; update_store_sections adds one.`);
        }
        if (ingredient.storeSection !== storeSection) changed.set(ingredientId, { ...ingredient, storeSection });
    }
    await saveIngredients(context, [...changed.values()]);
    return { changed: changed.size };
};

/**
 * update_store_sections: the whole list of sections in their new order. A
 * section given with its number keeps its ingredients under its new number;
 * one without is new; a section left out is removed and its ingredients are
 * in none afterwards.
 * @param context - Who is asking
 * @param args - `sections`: [{ section?, name }], in the store's order
 * @returns The sections now, and what happened to the ingredients
 */
export const updateStoreSections = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const wanted = objectListArgument(args, 'sections', MAX_SECTIONS);
    const [names, ingredients] = await Promise.all([loadSectionNames(context), loadIngredients(context)]);

    // Old number → new number, for every section kept.
    const renumbered = new Map<string, string>();
    const newNames: SectionNames = {};
    wanted.forEach((item, index) => {
        const newKey = String(index + 1);
        newNames[newKey] = textArgument(item, 'name', MAX_SECTION_NAME_LENGTH);
        if (item.section === undefined || item.section === null) return;
        const oldKey = String(numberArgument(item, 'section', { min: 1, max: MAX_SECTIONS * 1000 }));
        if (names[oldKey] === undefined) throw new ToolInputError(`There is no section ${oldKey} to keep.`);
        if (renumbered.has(oldKey)) throw new ToolInputError(`Section ${oldKey} is given twice.`);
        renumbered.set(oldKey, newKey);
    });

    const changed: Ingredient[] = [];
    let unsorted = 0;
    for (const ingredient of ingredients) {
        if (!ingredient.storeSection || names[ingredient.storeSection] === undefined) continue;
        const newKey = renumbered.get(ingredient.storeSection) ?? null;
        if (newKey === null) unsorted += 1;
        if (newKey !== ingredient.storeSection) changed.push({ ...ingredient, storeSection: newKey });
    }

    await writeParts(context, SECTION_NAMES_KEY, new Map([[WHOLE_ENTRY, newNames]]));
    await saveIngredients(context, changed);
    return {
        sections: Object.keys(newNames).sort(byNumber).map(key => ({ section: Number(key), name: newNames[key] })),
        ingredientsMoved: changed.length - unsorted,
        ingredientsNowUnsorted: unsorted,
    };
};

const SECTION_NUMBER = { type: 'integer', minimum: 1, description: 'A section number, as list_store_sections shows it.' };

/** The section tools, in the order `tools/list` returns them. */
export const SECTION_TOOLS: readonly Tool[] = [
    {
        name: 'list_store_sections',
        title: 'List store sections',
        description: 'The sections of the user\'s store in the order of the shopping list, each with the ingredients '
            + 'filed under it, and the ingredients in no section (shown last on the list as "Other").',
        inputSchema: { type: 'object', properties: {}, additionalProperties: false },
        annotations: { readOnlyHint: true },
        run: listStoreSections,
    },
    {
        name: 'set_ingredient_sections',
        title: 'File ingredients under store sections',
        description: 'Puts ingredients into store sections, e.g. "sort my ingredients into the sections". '
            + 'Section 0 takes an ingredient out of every section.',
        inputSchema: {
            type: 'object',
            properties: {
                assignments: {
                    type: 'array',
                    minItems: 1,
                    maxItems: MAX_ASSIGNMENTS,
                    items: {
                        type: 'object',
                        properties: {
                            ingredientId: { type: 'integer', minimum: 1 },
                            section: { type: 'integer', minimum: 0, description: 'A section number, or 0 for none.' },
                        },
                        required: ['ingredientId', 'section'],
                        additionalProperties: false,
                    },
                },
            },
            required: ['assignments'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
        run: setIngredientSections,
    },
    {
        name: 'update_store_sections',
        title: 'Rename, add, reorder or remove store sections',
        description: 'Sets the whole list of store sections, in the order the user walks through the store. '
            + 'Give each section to keep with its current number (from list_store_sections) and its name, new '
            + 'sections with a name only. Sections are numbered anew in this order and their ingredients follow; '
            + 'a section left out is removed and its ingredients end up in no section, so always list every section to keep.',
        inputSchema: {
            type: 'object',
            properties: {
                sections: {
                    type: 'array',
                    maxItems: MAX_SECTIONS,
                    items: {
                        type: 'object',
                        properties: {
                            section: SECTION_NUMBER,
                            name: { type: 'string', minLength: 1, maxLength: MAX_SECTION_NAME_LENGTH },
                        },
                        required: ['name'],
                        additionalProperties: false,
                    },
                },
            },
            required: ['sections'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
        run: updateStoreSections,
    },
];
