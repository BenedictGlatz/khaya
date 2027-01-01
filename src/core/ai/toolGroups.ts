// Which tools the AI gets (#559). Describing all of them takes about 13,000 tokens, sent with every single
// request, so a chat starts with those of everyday and the AI opens a further group when it needs one.

/** The groups that can be opened, with what each is for, as the AI reads it. */
export const TOOL_GROUPS = {
    planning: {
        about: 'plan, change and clear meals, meal prep, week presets, phase and refeed days, planning notes',
        tools: ['set_meal', 'clear_meal', 'tune_meal', 'make_dish_from_one_off', 'check_plan_targets', 'get_planner_weeks', 'set_meal_prep',
            'list_presets', 'save_preset', 'apply_preset', 'delete_preset', 'set_phase', 'set_refeed_days', 'get_planning_notes', 'update_planning_notes'],
    },
    food: {
        about: 'add, change and delete dishes and ingredients, micronutrients, store sections',
        tools: ['list_ingredients', 'add_dish', 'update_dish', 'delete_dishes', 'add_ingredient', 'update_ingredient', 'delete_ingredients',
            'set_ingredient_micronutrients', 'list_store_sections', 'set_ingredient_sections', 'update_store_sections'],
    },
    pictures: { about: 'draw or remove the picture of a dish', tools: ['get_dish_image_style', 'set_dish_image', 'clear_dish_image'] },
    training: { about: 'training plans, exercises and logged workouts', tools: ['get_training_plans', 'list_exercises', 'save_training_plan', 'delete_training_plan', 'get_workouts'] },
    history: { about: 'weight history, what was logged on several days, the tree and its points', tools: ['get_weight_history', 'get_day_log', 'get_tree'] },
} as const satisfies Record<string, { about: string; tools: readonly string[] }>;

/** One of {@link TOOL_GROUPS}. */
export type ToolGroup = keyof typeof TOOL_GROUPS;

/** The tool that opens groups. The app answers it itself. */
export const OPEN_TOOLS = 'open_tools';

/** A tool as the server lists it. */
export interface ListedTool {
    name: string;
    title?: string;
    description: string;
    inputSchema: Record<string, unknown>;
    annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean };
}

/** A tool in the OpenAI format. */
export interface FunctionTool {
    type: 'function';
    function: { name: string; description: string; parameters: Record<string, unknown> };
}

const GROUP_NAMES = Object.keys(TOOL_GROUPS) as ToolGroup[];
const groupOf = (name: string): ToolGroup | null => GROUP_NAMES.find(group => (TOOL_GROUPS[group].tools as readonly string[]).includes(name)) ?? null;

const asFunction = ({ name, description, inputSchema }: ListedTool): FunctionTool => ({ type: 'function', function: { name, description, parameters: inputSchema } });

/**
 * The groups a call of {@link OPEN_TOOLS} asks for.
 * @param args - Its arguments
 * @returns The known ones among them
 */
export const groupsIn = (args: Record<string, unknown>): ToolGroup[] => GROUP_NAMES.filter(group => Array.isArray(args.groups) && args.groups.includes(group));

/**
 * The tools to send with a request: those of everyday, the opened groups, and the one that opens more. A tool that is
 * in no group is always there, so a new one is never lost.
 * @param tools - Every tool of the server
 * @param open - The groups opened so far
 * @returns The tools in the provider's format
 */
export const functionsFor = (tools: readonly ListedTool[], open: ReadonlySet<ToolGroup>): FunctionTool[] => {
    const offered = tools.filter(({ name }) => {
        const group = groupOf(name);
        return group === null || open.has(group);
    });
    const closed = GROUP_NAMES.filter(group => !open.has(group));
    if (closed.length === 0) return offered.map(asFunction);
    return [...offered.map(asFunction), asFunction({
        name: OPEN_TOOLS,
        description: `Gives you further tools from your next step on. Groups: ${closed.map(group => `${group} (${TOOL_GROUPS[group].about})`).join('; ')}.`,
        inputSchema: {
            type: 'object', properties: { groups: { type: 'array', minItems: 1, items: { type: 'string', enum: closed } } }, required: ['groups'], additionalProperties: false,
        },
    })];
};

/**
 * Whether the user is asked before a tool runs: when it deletes or overwrites something. One that does not say counts as such.
 * @param tool - The tool
 * @returns True if it has to be asked
 */
export const needsConsent = ({ annotations }: ListedTool): boolean => annotations?.readOnlyHint !== true && annotations?.destructiveHint !== false;
