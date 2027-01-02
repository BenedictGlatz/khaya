// Says in the user's words what a tool did or wants to do (#559). It reads the call itself, not what the AI
// says about it, so the bubble shows what really happens.
import type { ToolUse } from '@core/ai';
import { loadAllDishes, loadAllIngredients, loadAllWeekPresets, loadTrainingSplits } from '@core/storage';
import { fromLocalISODate } from '@core/utils/dates';
import i18n from '@i18n/i18n';
import strings from './toolText.i18n';

/** One line of the bubble. */
export interface ToolLine {
    label: string;
    value: string;
}

/**
 * Whether something is lost for good with a tool, so that its question and its button are red.
 * @param tool - The tool's name
 * @returns True if it deletes
 */
export const isDeleting = (tool: string): boolean => /^(delete|clear)_/.test(tool);

/** The names behind the ids the tools work with. */
export interface KnownNames {
    dish: ReadonlyMap<string, string>;
    ingredient: ReadonlyMap<string, string>;
    preset: ReadonlyMap<string, string>;
    plan: ReadonlyMap<string, string>;
}

type Args = Readonly<Record<string, unknown>>;
type Key = keyof typeof strings.en;

const SHOWN_NAMES = 3;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const say = (key: string, values?: Record<string, unknown>): string => i18n.t(`${strings.namespace}:${key}`, values);
const has = (key: string): key is Key => Object.prototype.hasOwnProperty.call(strings.en, key);
const sayIfKnown = (value: unknown): string => (typeof value === 'string' ? (has(value) ? say(value) : value) : '');
const textOf = (value: unknown): string => (typeof value === 'string' || typeof value === 'number' ? String(value) : '');
const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const fieldOf = (item: unknown, field: string): unknown => (typeof item === 'object' && item !== null ? (item as Args)[field] : undefined);

const joined = (names: string[]): string => {
    const known = names.filter(Boolean);
    return known.length > SHOWN_NAMES ? `${known.slice(0, SHOWN_NAMES).join(', ')} +${known.length - SHOWN_NAMES}` : known.join(', ');
};

const slotName = (slot: unknown): string => (typeof slot === 'string' ? (slot.startsWith('snack') ? say('snack') : sayIfKnown(slot)) : '');
const number = (value: unknown): string => (typeof value === 'number' ? value.toLocaleString(i18n.language) : '');

const nameOf = (names: KnownNames, tool: string, args: Args): string => {
    if (typeof args.name === 'string') return args.name;
    const ids = args.ids !== undefined ? listOf(args.ids) : [args.id ?? args.dishId].filter(id => id !== undefined);
    if (tool.includes('dish')) return joined(ids.map(id => names.dish.get(textOf(id)) ?? ''));
    if (tool === 'set_ingredient_micronutrients') return joined(listOf(args.ingredients).map(item => names.ingredient.get(textOf(fieldOf(item, 'id'))) ?? ''));
    if (tool.includes('ingredient')) return joined(ids.map(id => names.ingredient.get(textOf(id)) ?? ''));
    if (tool.includes('preset')) return names.preset.get(textOf(args.presetId)) ?? '';
    if (tool.includes('training')) return names.plan.get(textOf(args.planId)) ?? '';
    return '';
};

const valueOf = (names: KnownNames, tool: string, args: Args): string => {
    switch (tool) {
        case 'log_water': return typeof args.add === 'number' ? `${args.add > 0 ? '+' : ''}${say('glasses', { count: args.add })}` : say('glasses', { count: args.total });
        case 'log_caffeine': return args.drink === undefined ? `${number(args.mg)} mg` : sayIfKnown(args.drink);
        case 'log_sauna': return say('minutes', { count: args.minutes });
        case 'log_stress': return say('ofFive', { count: args.level });
        case 'log_steps': return [number(args.steps), typeof args.cyclingMinutes === 'number' ? say('cycling', { count: args.cyclingMinutes }) : ''].filter(Boolean).join(', ');
        case 'log_activity': return sayIfKnown(args.kind);
        case 'log_sleep': return `${textOf(args.asleep)}–${textOf(args.awake)}`;
        case 'log_habit': return say(args.done === true ? 'done' : 'notDone');
        case 'log_smoking': return say(args.smoked === true ? 'smoked' : 'smokeFree');
        case 'log_alcohol': return args.none === true ? say('none') : `${typeof args.count === 'number' && args.count > 1 ? `${args.count} × ` : ''}${sayIfKnown(args.drink)}`;
        case 'delete_day_entry': return sayIfKnown(args.entry);
        case 'set_phase': return sayIfKnown(args.phase);
        case 'set_refeed_days': return say(args.taken === false ? 'notDone' : 'done');
        case 'set_meal': return [slotName(args.slot), joined(listOf(args.dishes).map(dish => names.dish.get(textOf(fieldOf(dish, 'dishId'))) ?? ''))].filter(Boolean).join(': ');
        case 'add_one_off_meal': return [slotName(args.slot), textOf(args.name)].filter(Boolean).join(': ');
        case 'clear_meal':
        case 'check_meal': return slotName(args.slot);
        default: return nameOf(names, tool, args);
    }
};

// The day, unless it is today.
const dayOf = (args: Args, today: string): string => {
    const date = typeof args.date === 'string' ? args.date : textOf(args.start ?? args.at).slice(0, 'YYYY-MM-DD'.length);
    return DATE_PATTERN.test(date) && date !== today ? fromLocalISODate(date).toLocaleDateString(i18n.language, { weekday: 'short', day: 'numeric', month: 'numeric' }) : '';
};

const labelKeyOf = (tool: string, args: Args): string => {
    if (tool === 'log_habit') return args.habit === 'sunscreen' ? 'sunscreen' : 'contacts';
    if (tool === 'check_meal' && args.eaten === false) return 'uncheck_meal';
    return has(tool) ? tool : 'other';
};

/**
 * One line on what a tool did.
 * @param use - The tool and its arguments
 * @param names - The names behind the ids
 * @param today - Today, which needs no date
 * @returns The line
 */
export const lineOf = ({ tool, args }: ToolUse, names: KnownNames, today: string): ToolLine => ({
    label: say(labelKeyOf(tool.name, args)),
    value: [valueOf(names, tool.name, args), dayOf(args, today)].filter(Boolean).join(' · '),
});

/**
 * All the bubble shows of what a tool did: a meal without a dish comes with its values, which are often estimated.
 * @param use - The tool and its arguments
 * @param names - The names behind the ids
 * @param today - Today, which needs no date
 * @returns The lines
 */
export const linesOf = (use: ToolUse, names: KnownNames, today: string): ToolLine[] => {
    const line = lineOf(use, names, today);
    if (use.tool.name !== 'add_one_off_meal') return [line];
    const { calories, protein, carbs, fat, servings } = use.args;
    const eaten = (value: unknown): string => number(typeof value === 'number' ? Math.round(value * (typeof servings === 'number' ? servings : 1)) : 0);
    return [line, { label: `${eaten(calories)} kcal`, value: say('macros', { protein: eaten(protein), carbs: eaten(carbs), fat: eaten(fat) }) }];
};

/**
 * What a question is about: the thing itself, and its day unless it is today.
 * @param use - The tool and its arguments
 * @param names - The names behind the ids
 * @param today - Today, which needs no date
 * @returns The line, with empty texts where nothing can be named
 */
export const subjectOf = ({ tool, args }: ToolUse, names: KnownNames, today: string): ToolLine => ({ label: valueOf(names, tool.name, args), value: dayOf(args, today) });

/**
 * The question before a tool that deletes or overwrites.
 * @param use - The tool and its arguments
 * @returns The question
 */
export const questionOf = ({ tool }: ToolUse): string => say(has(`ask_${tool.name}`) ? `ask_${tool.name}` : 'ask_other');

const byId = (items: readonly { id: number | string; name: string }[]): ReadonlyMap<string, string> => new Map(items.map(({ id, name }) => [String(id), name]));

/**
 * Reads the names of everything the tools may name by id. Read before a turn, so what it deletes still has one.
 * @returns The names
 */
export const loadNames = async (): Promise<KnownNames> => {
    const [dishes, ingredients, presets, plans] = await Promise.all([loadAllDishes(), loadAllIngredients(), loadAllWeekPresets(), loadTrainingSplits()]);
    return { dish: byId(dishes), ingredient: byId(ingredients), preset: byId(presets), plan: byId(plans) };
};
