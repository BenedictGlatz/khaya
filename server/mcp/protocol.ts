/**
 * /api/mcp: the Model Context Protocol over Streamable HTTP, so Claude can plan
 * meals with the user's own data (ADR 0002). Each POST carries one JSON-RPC
 * message and gets one JSON answer; the server never starts a stream, so GET
 * is refused. Claude signs in with an OAuth token (ADR 0017, `server/oauth/`);
 * the Access login works too, while the route is not yet let past Access.
 */
import { PLAN_CALORIE_TOLERANCE } from '@core/constants';
import type { KeyFetcher } from '../accessAuth';
import type { ServerEnv } from '../env';
import { HTTP, json, notConfigured } from '../http';
import { OAUTH_PATHS } from '../oauth/oauthClients';
import { bearerUser } from '../oauth/oauthToken';
import { ensureSchema } from '../schema';
import { signedInUser } from '../sync';
import { ToolInputError } from './toolInput';
import type { ToolArguments } from './toolInput';
import { TOOLS } from './tools';
import { loadPlanningNotes, notesInstructions } from './notesTools';
import { loadWeekStartDay, weekStartInstructions } from './weekTools';
import type { ToolContext } from './userRecords';

/** The protocol versions this server speaks, newest first. */
export const PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'] as const;
const LATEST_PROTOCOL_VERSION = PROTOCOL_VERSIONS[0];
const SERVER_VERSION = '1.0.0';
/** Bytes of one request body. */
const MAX_REQUEST_BYTES = 100_000;

// JSON-RPC error codes.
const PARSE_ERROR = -32700;
const INVALID_REQUEST = -32600;
const METHOD_NOT_FOUND = -32601;
const INVALID_PARAMS = -32602;
const INTERNAL_ERROR = -32603;

const INSTRUCTIONS = 'Khaya is the user\'s meal planner. Plan with the user\'s own dishes (list_dishes) and aim at '
    + 'their daily targets (get_targets). The rule for every planned day: protein at least the target, and kcal within '
    + `${PLAN_CALORIE_TOLERANCE} of the target, either way. The tools that change meals answer with \`targetCheck\` for the `
    + 'changed days; before you say a plan is done, call check_plan_targets for its days and fix every failing day with '
    + 'portions (set_meal), ingredient amounts (tune_meal) or another dish. If a day cannot be fitted with the user\'s '
    + 'dishes, say which day and by how much. Days are YYYY-MM-DD; slots are breakfast, lunch, dinner, supplements (creatine, vitamins; leave them as they are unless asked) and snack1, '
    + 'snack2, …. New foods (from a label photo or looked up) are saved with add_ingredient, values per '
    + '100 g; update_ingredient and update_dish correct what is saved, and the dishes\' nutrition follows. Whole '
    + 'weeks can be saved as presets (save_preset), laid over a week (list_presets, apply_preset) and deleted '
    + '(delete_preset). For a meal prep, plan the same dish in the same slot on following days: if its recipe makes more than one '
    + 'portion, it counts as cooked once on the first day, and get_week_plan\'s mealPreps say how much to cook (set_meal_prep marks a meal cooked fresh). '
    + 'Pictures of dishes: draw one only when the user asks, after reading get_dish_image_style, with set_dish_image. '
    + 'Training: get_training_plans shows the plans and the sets each muscle gets in a week beside its minimum and best range, get_workouts '
    + 'what was lifted; change a plan with save_training_plan, with exercises from list_exercises. '
    + 'The day: get_day gives one day at a glance (targets, eaten, planned, training and the cards on Start), get_day_log several days, get_tree the tree and where its points came from; '
    + 'the log_ tools note water, caffeine, sauna, stress, steps, activity, sleep, contacts, sunscreen, smoking and alcohol, delete_day_entry takes one entry back. Log only what the user says happened, '
    + 'on their own local date. What Apple Health measured stays as it is. '
    + 'Changes appear on every device of the user within seconds.';

// The parts of the instructions that depend on the user: which day their weeks
// start on (#239) and their own planning notes, like an extra system prompt (#233).
const userInstructions = async (context: ToolContext): Promise<string> => {
    const [weekStartDay, notes] = await Promise.all([loadWeekStartDay(context), loadPlanningNotes(context)]);
    return weekStartInstructions(weekStartDay) + notesInstructions(notes);
};

type RequestId = string | number;

interface RpcMessage {
    jsonrpc: '2.0';
    id?: RequestId;
    method: string;
    params?: Record<string, unknown>;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const isRpcMessage = (value: unknown): value is RpcMessage =>
    isObject(value)
    && value.jsonrpc === '2.0'
    && typeof value.method === 'string'
    && (value.id === undefined || typeof value.id === 'string' || typeof value.id === 'number')
    && (value.params === undefined || isObject(value.params));

const rpcResult = (id: RequestId, result: unknown): Response => json(HTTP.ok, { jsonrpc: '2.0', id, result });

const rpcError = (id: RequestId | null, code: number, message: string): Response =>
    json(HTTP.ok, { jsonrpc: '2.0', id, error: { code, message } });

/**
 * A tool's answer: its JSON as text for any client, and as structured content.
 * @param value - What the tool returned
 * @param isError - Whether the tool refused the arguments
 * @returns The `tools/call` result
 */
const toolResult = (value: unknown, isError = false): Record<string, unknown> => ({
    content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) }],
    ...(isError ? {} : { structuredContent: value }),
    isError,
});

/**
 * Runs one tool call.
 * @param context - Who is asking
 * @param params - The call's `name` and `arguments`
 * @returns The tool's result, or null when no tool has that name
 */
const callTool = async (context: ToolContext, params: Record<string, unknown>): Promise<Record<string, unknown> | null> => {
    const tool = TOOLS.find(candidate => candidate.name === params.name);
    if (!tool) return null;
    const args: ToolArguments = isObject(params.arguments) ? params.arguments : {};
    try {
        return toolResult(await tool.run(context, args));
    } catch (error) {
        if (error instanceof ToolInputError) return toolResult(error.message, true);
        throw error;
    }
};

/**
 * Answers one JSON-RPC request.
 * @param context - Who is asking
 * @param message - The request; it has an id
 * @param id - The request's id
 * @returns The JSON-RPC response
 */
const answer = async (context: ToolContext, message: RpcMessage, id: RequestId): Promise<Response> => {
    const params = message.params ?? {};
    switch (message.method) {
        case 'initialize': {
            const asked = params.protocolVersion;
            const supported = (PROTOCOL_VERSIONS as readonly unknown[]).includes(asked);
            return rpcResult(id, {
                protocolVersion: supported ? asked : LATEST_PROTOCOL_VERSION,
                capabilities: { tools: { listChanged: false } },
                serverInfo: { name: 'khaya', title: 'Khaya', version: SERVER_VERSION },
                instructions: INSTRUCTIONS + await userInstructions(context),
            });
        }
        case 'ping':
            return rpcResult(id, {});
        case 'tools/list':
            return rpcResult(id, {
                tools: TOOLS.map(({ name, title, description, inputSchema, annotations }) =>
                    ({ name, title, description, inputSchema, annotations })),
            });
        case 'tools/call': {
            const result = await callTool(context, params);
            return result ? rpcResult(id, result) : rpcError(id, INVALID_PARAMS, `Unknown tool: ${String(params.name)}`);
        }
        default:
            return rpcError(id, METHOD_NOT_FOUND, `Unknown method: ${message.method}`);
    }
};

/**
 * The 401 that tells a client where to sign in (RFC 9728): the address of the
 * metadata naming this server's sign-in.
 * @param request - The incoming request
 * @param error - `invalid_token` when a token was sent but is not valid
 * @returns The response
 */
const signInRequired = (request: Request, error?: 'invalid_token'): Response => {
    const metadata = `${new URL(request.url).origin}${OAUTH_PATHS.resourceMetadata}`;
    const challenge = `Bearer ${error ? `error="${error}", ` : ''}resource_metadata="${metadata}"`;
    return new Response(JSON.stringify({ error: error ?? 'not-signed-in' }), {
        status: HTTP.unauthorized,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'WWW-Authenticate': challenge },
    });
};

/**
 * Who is calling: the user of an OAuth access token, or else of the Access login.
 * @param request - The incoming request
 * @param env - The function's environment
 * @param fetchKeys - Where the Access public keys come from; replaced in tests
 * @param now - The current time in milliseconds
 * @returns The database and the user, or the response to give instead
 */
const mcpSession = async (
    request: Request,
    env: ServerEnv,
    fetchKeys: KeyFetcher | undefined,
    now: number,
): Promise<{ db: D1Database; user: string } | Response> => {
    if (!env.DB) return notConfigured();
    await ensureSchema(env.DB);
    const tokenUser = await bearerUser(request, env.DB, now);
    if (tokenUser === 'invalid') return signInRequired(request, 'invalid_token');
    if (tokenUser !== null) return { db: env.DB, user: tokenUser };

    const session = await signedInUser(request, env, fetchKeys);
    return session instanceof Response && session.status === HTTP.unauthorized ? signInRequired(request) : session;
};

/**
 * POST /api/mcp: one JSON-RPC message from Claude.
 * @param request - The incoming request
 * @param env - The function's environment
 * @param fetchKeys - Where the Access public keys come from; replaced in tests
 * @param now - The current time in milliseconds; replaced in tests
 * @returns The JSON-RPC answer; 202 for a notification; 401 (pointing to the sign-in), 413 or 503 before any
 */
export const handleMcpPost = async (
    request: Request,
    env: ServerEnv,
    fetchKeys?: KeyFetcher,
    now: () => number = Date.now,
): Promise<Response> => {
    const session = await mcpSession(request, env, fetchKeys, now());
    if (session instanceof Response) return session;

    const text = await request.text();
    if (text.length > MAX_REQUEST_BYTES) return json(HTTP.payloadTooLarge, { error: 'too-large' });
    let body: unknown;
    try {
        body = JSON.parse(text);
    } catch {
        return rpcError(null, PARSE_ERROR, 'The body is not JSON.');
    }
    // Batches were dropped from the protocol in 2025-06-18; one message per request.
    if (!isRpcMessage(body)) return rpcError(null, INVALID_REQUEST, 'Expected one JSON-RPC 2.0 message.');
    // A notification (no id), such as notifications/initialized, needs no answer.
    if (body.id === undefined) return new Response(null, { status: HTTP.accepted });

    const context: ToolContext = { db: session.db, user: session.user, now };
    try {
        return await answer(context, body, body.id);
    } catch {
        return rpcError(body.id, INTERNAL_ERROR, 'The request failed on the server.');
    }
};

/**
 * GET /api/mcp: this server sends nothing unasked, so it offers no stream.
 * @returns 405, as the protocol asks of a server without one
 */
export const handleMcpGet = (): Response =>
    new Response(null, { status: HTTP.methodNotAllowed, headers: { Allow: 'POST' } });
