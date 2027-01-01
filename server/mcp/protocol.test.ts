/**
 * @jest-environment node
 */
import { FALLBACK_TARGETS, dailyTargets, normalizeProfileSettings } from '@core/calculations';
import type { UserProfile } from '@core/storage/types';
import { joinEntry } from '@core/sync/records';
import { createTestSigner } from '../accessToken.test-helper';
import type { TestSigner } from '../accessToken.test-helper';
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pullRecords, pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { handleMcpGet, handleMcpPost } from './protocol';

const TEAM = 'team.cloudflareaccess.com';
const AUD = 'aud-tag';
const URL_BASE = 'https://fit-fuel.example/api/mcp';
const ME = 'me@example.org';
const NOW = 1_800_000_000_000;

let signer: TestSigner;
let env: { DB: D1Database; ACCESS_AUD: string; ACCESS_TEAM_DOMAIN: string };

beforeAll(async () => {
    signer = await createTestSigner();
});

const oats = { id: 1, name: 'Oats', caloriesPer100g: 370, proteinPer100g: 13, carbsPer100g: 60, fatPer100g: 7, pricePerKg: 2 };
const milk = { id: 2, name: 'Milk', caloriesPer100g: 64, proteinPer100g: 3.4, carbsPer100g: 4.8, fatPer100g: 3.5, pricePerKg: 1 };
const porridge = {
    id: 10, name: 'Porridge', servings: 2, totalCalories: 1000, totalProtein: 40, totalCarbs: 140, totalFat: 30, totalPrice: 1,
    ingredients: [{ ingredientId: 1, grams: 200 }, { ingredientId: 2, grams: 400 }],
};
const salad = { id: 11, name: 'Salad', servings: 1, totalCalories: 300, totalProtein: 10, totalCarbs: 20, totalFat: 15, totalPrice: 2, ingredients: [] };

const profile = {
    name: 'Me', birthday: '1996-01-01', gender: 'M', height: 180, weight: 80, kcalAdjustment: 0,
    activities: { sleep: 8, sitLie: 2, sit: 8, sitWalk: 3, walkStand: 2, stressful: 1 },
    settings: { goalPhase: 'cut' },
};

const stored = (key: string, part: string, value: unknown): SyncRecordIn =>
    ({ key, part, value: JSON.stringify(value), updatedAt: 1000 });

// A fresh database per test, holding what a device pushed.
beforeEach(async () => {
    env = { DB: sqliteD1(), ACCESS_AUD: AUD, ACCESS_TEAM_DOMAIN: TEAM };
    await ensureSchema(env.DB);
    await pushRecords(env.DB, ME, [
        stored('@fit_fuel_ingredients', '1', oats),
        stored('@fit_fuel_ingredients', '2', milk),
        stored('@fit_fuel_dishes', '10', porridge),
        stored('@fit_fuel_dishes', '11', salad),
        stored('@fit_fuel_meal_plans', '2026-12-14', {
            breakfast: [{ entryId: 'e1', dishId: 10, servingsEaten: 1, consumedAt: '2026-12-14T08:00:00.000Z' }],
        }),
        stored('@fit_fuel_user_profile', '', profile),
        stored('@fit_fuel_weight_history', '2026-12-01', { weight: 82, timestamp: '2026-12-01T07:00:00.000Z' }),
        stored('@fit_fuel_weight_history', '2026-12-10', { weight: 81, timestamp: '2026-12-10T07:00:00.000Z' }),
    ]);
});

// Sends one JSON-RPC message as the signed-in user.
const send = async (message: unknown, email = ME): Promise<Response> => {
    const request = new Request(URL_BASE, {
        method: 'POST',
        headers: { 'Cf-Access-Jwt-Assertion': await signer.signToken({
            aud: [AUD], iss: `https://${TEAM}`, exp: Math.floor(Date.now() / 1000) + 600, email,
        }), 'Content-Type': 'application/json' },
        body: typeof message === 'string' ? message : JSON.stringify(message),
    });
    return handleMcpPost(request, env, signer.keys, () => NOW);
};

interface RpcAnswer {
    result?: Record<string, unknown>;
    error?: { code: number };
}

let nextId = 1;
const rpc = async (method: string, params?: unknown): Promise<RpcAnswer> =>
    (await send({ jsonrpc: '2.0', id: nextId++, method, params })).json() as Promise<RpcAnswer>;

// Calls a tool and returns its JSON answer, or the error text.
const call = async (name: string, args: Record<string, unknown> = {}): Promise<{ isError: boolean; value: unknown }> => {
    const { result } = await rpc('tools/call', { name, arguments: args });
    const content = result?.content as { text: string }[];
    const isError = result?.isError === true;
    return { isError, value: isError ? content[0]?.text : result?.structuredContent };
};

const storedPlan = async (date: string): Promise<unknown> => {
    const { results } = await env.DB
        .prepare('SELECT value FROM sync_records WHERE user = ? AND data_key = ? AND part = ?')
        .bind(ME, '@fit_fuel_meal_plans', date)
        .all<{ value: string | null }>();
    const value = results[0]?.value;
    return value === undefined ? undefined : value === null ? null : JSON.parse(value);
};

describe('/api/mcp', () => {
    it('needs the setup and a login, and offers no stream', async () => {
        expect((await handleMcpPost(new Request(URL_BASE, { method: 'POST' }), {})).status).toBe(503);
        expect((await handleMcpPost(new Request(URL_BASE, { method: 'POST', body: '{}' }), env, signer.keys)).status).toBe(401);
        expect(handleMcpGet().status).toBe(405);
    });

    it('starts a session in the version the client asks for, and lists the tools', async () => {
        const init = await rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 't', version: '1' } });
        expect(init.result).toMatchObject({ protocolVersion: '2025-03-26', capabilities: { tools: {} }, serverInfo: { name: 'khaya' } });
        const unknownVersion = await rpc('initialize', { protocolVersion: '1999-01-01' });
        expect(unknownVersion.result?.protocolVersion).toBe('2025-06-18');

        const notification = await send({ jsonrpc: '2.0', method: 'notifications/initialized' });
        expect(notification.status).toBe(202);

        const { result } = await rpc('tools/list');
        expect((result?.tools as { name: string }[]).map(tool => tool.name)).toEqual([
            'get_planning_notes', 'update_planning_notes', 'get_targets', 'check_plan_targets', 'get_planner_weeks', 'list_dishes', 'list_ingredients', 'get_week_plan', 'list_presets',
            'set_meal', 'clear_meal', 'tune_meal', 'add_one_off_meal', 'make_dish_from_one_off', 'add_dish', 'update_dish', 'delete_dishes', 'add_ingredient', 'update_ingredient',
            'set_ingredient_micronutrients', 'delete_ingredients',
            'save_preset', 'apply_preset', 'delete_preset', 'check_meal', 'set_meal_prep', 'get_weight_history', 'set_phase', 'set_refeed_days', 'list_store_sections', 'set_ingredient_sections', 'update_store_sections',
            'get_shopping_list', 'get_dish_image_style', 'set_dish_image', 'clear_dish_image',
            'get_training_plans', 'list_exercises', 'save_training_plan', 'delete_training_plan', 'get_workouts',
            'get_day', 'get_day_log', 'get_tree', 'log_water', 'log_caffeine', 'log_sauna', 'log_stress', 'log_steps', 'log_activity', 'log_sleep', 'log_habit', 'log_smoking', 'log_alcohol', 'delete_day_entry',
        ]);
        expect(init.result?.instructions).toEqual(expect.stringContaining('get_planner_weeks'));
        expect(init.result?.instructions).toEqual(expect.stringContaining('get_dish_image_style'));
        expect(init.result?.instructions).toEqual(expect.stringContaining('weeks start on Monday'));
        expect(init.result?.instructions).toEqual(expect.stringContaining('protein at least the target, and kcal within 50'));
        expect(init.result?.instructions).toEqual(expect.stringContaining('no planning notes yet'));
    });

    it('tells Claude the week start set in the app, so "this week" follows it (#239)', async () => {
        await pushRecords(env.DB, ME, [{ ...stored('@fit_fuel_user_profile', '', { ...profile, settings: { weekStartDay: 6 } }), updatedAt: 2000 }]);
        const init = await rpc('initialize', { protocolVersion: '2025-06-18' });
        expect(init.result?.instructions).toEqual(expect.stringContaining('"this week" is the Saturday-to-Friday week'));
    });

    it('hands the user\'s planning notes over with the instructions, like an extra system prompt', async () => {
        await call('update_planning_notes', { notes: 'Dinner warm, weekdays quick.' });
        const init = await rpc('initialize', { protocolVersion: '2025-06-18' });
        expect(init.result?.instructions).toEqual(expect.stringMatching(/Follow them[\s\S]*Dinner warm, weekdays quick\.$/));
    });

    it('answers malformed messages and unknown names with JSON-RPC errors', async () => {
        const errorCode = async (response: Response): Promise<number> => ((await response.json()) as RpcAnswer).error?.code ?? 0;
        expect(await errorCode(await send('{oops'))).toBe(-32700);
        expect(await errorCode(await send([{ jsonrpc: '2.0', id: 1, method: 'ping' }]))).toBe(-32600);
        expect((await rpc('resources/list')).error?.code).toBe(-32601);
        expect((await rpc('tools/call', { name: 'drop_tables' })).error?.code).toBe(-32602);
        expect((await rpc('ping')).result).toEqual({});
    });

    it('lists dishes per portion, with their ingredients', async () => {
        const { value } = await call('list_dishes');
        // The planning habits each dish also carries are checked in slotHabits.test.ts.
        expect(value).toMatchObject({
            dishes: [
                {
                    id: 10, name: 'Porridge', servings: 2,
                    perServing: { calories: 500, protein: 20, carbs: 70, fat: 15 },
                    ingredients: [{ ingredientId: 1, name: 'Oats', grams: 200 }, { ingredientId: 2, name: 'Milk', grams: 400 }],
                },
                { id: 11, name: 'Salad', servings: 1, perServing: { calories: 300, protein: 10, carbs: 20, fat: 15 }, ingredients: [] },
            ],
        });
        const ingredients = await call('list_ingredients');
        expect(ingredients.value).toMatchObject({ ingredients: [{ id: 1, name: 'Oats', per100g: { calories: 370 } }, { id: 2 }] });
    });

    it('works out the targets as the app does, from the latest weigh-in', async () => {
        const { value } = await call('get_targets');
        expect(value).toMatchObject({ goalPhase: 'cut', weight: 81, calorieTolerance: 50, plannerCalorieTolerance: 100, profileComplete: true });
        const expected = dailyTargets({ ...profile, settings: normalizeProfileSettings(profile.settings) } as UserProfile, 81, 'cut');
        expect(expected.calories).not.toBe(FALLBACK_TARGETS.calories);
        expect(value).toMatchObject(expected);
    });

    it('returns the planned days with their nutrition, check-offs and how a planned day stands against the targets', async () => {
        const { value } = await call('get_week_plan', { start: '2026-12-14', days: 2 });
        const { value: targets } = await call('get_targets') as { value: { calories: number; protein: number } };
        expect(value).toEqual({
            days: [
                {
                    date: '2026-12-14',
                    slots: ['breakfast', 'lunch', 'dinner', 'supplements'],
                    meals: { breakfast: [{ entryId: 'e1', dishId: 10, dish: 'Porridge', servingsEaten: 1, eaten: true, calories: 500, protein: 20, carbs: 70, fat: 15 }] },
                    total: { calories: 500, protein: 20, carbs: 70, fat: 15 },
                    targetCheck: { caloriesOffBy: 500 - targets.calories, proteinMissing: targets.protein - 20, meetsTargets: false },
                },
                { date: '2026-12-15', slots: ['breakfast', 'lunch', 'dinner', 'supplements'], meals: {}, total: { calories: 0, protein: 0, carbs: 0, fat: 0 } },
            ],
            mealPreps: [],
        });
        expect((await call('get_week_plan', { start: '2026-02-30' })).isError).toBe(true);
    });

    it('sets a slot, keeping the check-off of a dish that stays', async () => {
        const result = await call('set_meal', {
            date: '2026-12-14', slot: 'breakfast', dishes: [{ dishId: 10, servings: 1.5 }, { dishId: 11 }],
        });
        expect(result.isError).toBe(false);
        const day = await storedPlan('2026-12-14') as { breakfast: Record<string, unknown>[] };
        expect(day.breakfast).toHaveLength(2);
        expect(day.breakfast[0]).toEqual({ entryId: 'e1', dishId: 10, servingsEaten: 1.5, consumedAt: '2026-12-14T08:00:00.000Z' });
        expect(day.breakfast[1]).toMatchObject({ dishId: 11, servingsEaten: 1, consumedAt: null });

        await call('set_meal', { date: '2026-12-20', slot: 'snack2', dishes: [{ dishId: 11 }] });
        expect(await storedPlan('2026-12-20')).toMatchObject({ snack2: [{ dishId: 11 }] });
    });

    it('refuses unknown dishes and slots in words Claude can act on', async () => {
        const unknownDish = await call('set_meal', { date: '2026-12-14', slot: 'lunch', dishes: [{ dishId: 99 }] });
        expect(unknownDish).toEqual({ isError: true, value: expect.stringContaining('99') });
        const badSlot = await call('set_meal', { date: '2026-12-14', slot: 'brunch', dishes: [] });
        expect(badSlot.isError).toBe(true);
        expect(await storedPlan('2026-12-14')).toMatchObject({ breakfast: [{ entryId: 'e1' }] });
    });

    it('clears a slot, and a cleared day becomes a removed record every device drops', async () => {
        await call('set_meal', { date: '2026-12-14', slot: 'dinner', dishes: [{ dishId: 11 }] });
        expect((await call('clear_meal', { date: '2026-12-14', slot: 'breakfast' })).value).toMatchObject({ removed: 1 });
        expect(await storedPlan('2026-12-14')).toEqual({ dinner: [expect.objectContaining({ dishId: 11 })] });

        expect((await call('clear_meal', { date: '2026-12-14' })).value).toMatchObject({ removed: 1 });
        expect(await storedPlan('2026-12-14')).toBeNull();
    });

    it('adds a dish with totals from its ingredients', async () => {
        const result = await call('add_dish', { name: 'Overnight oats', servings: 2, ingredients: [{ ingredientId: 1, grams: 100 }, { ingredientId: 2, grams: 200 }] });
        expect(result.value).toEqual({ id: NOW, name: 'Overnight oats', servings: 2, totalCalories: 498, totalProtein: 20 });
        const { value } = await call('list_dishes');
        expect((value as { dishes: { name: string }[] }).dishes.map(dish => dish.name)).toEqual(['Porridge', 'Salad', 'Overnight oats']);
        expect((await call('add_dish', { name: 'Air', ingredients: [{ ingredientId: 5, grams: 1 }] })).isError).toBe(true);
    });

    it('writes records a device pulls and joins into the web backend\'s format', async () => {
        const before = await pullRecords(env.DB, ME, 0);
        await call('set_meal', { date: '2026-12-15', slot: 'lunch', dishes: [{ dishId: 11 }] });
        const pulled = await pullRecords(env.DB, ME, before.cursor);
        expect(pulled.records.map(record => [record.key, record.part, record.updatedAt])).toEqual([['@fit_fuel_meal_plans', '2026-12-15', NOW]]);

        const parts = new Map<string, string>();
        for (const record of (await pullRecords(env.DB, ME, 0)).records) {
            if (record.key === '@fit_fuel_meal_plans' && record.value !== null) parts.set(record.part, record.value);
        }
        const plans = JSON.parse(joinEntry('@fit_fuel_meal_plans', parts) ?? '{}');
        expect(plans['2026-12-15']).toEqual({ lunch: [expect.objectContaining({ dishId: 11, servingsEaten: 1, consumedAt: null })] });
        expect(plans['2026-12-14'].breakfast[0].entryId).toBe('e1');
    });

    it('keeps each user to their own records', async () => {
        const response = await send({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'list_dishes' } }, 'other@example.org');
        const answer = (await response.json()) as RpcAnswer;
        expect(answer.result?.structuredContent).toEqual({ dishes: [] });
    });
});
