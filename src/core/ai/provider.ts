// Calls to the AI provider the user chose, straight from the device (#559, ADR 0087). The key goes into the
// request's header and nowhere else: no log, no error text and no server of ours sees it.
import type { AiAccess } from '@core/storage';
import { readModels, testModels } from './models';
import type { AiModel } from './models';
import type { FunctionTool } from './toolGroups';

/** Why the provider gave no answer. */
export type AiProblem = 'address' | 'offline' | 'key' | 'credit' | 'busy' | 'refused';

/** What came back: the value, or why there is none. */
export type AiResult<Value> = { ok: true; value: Value } | { ok: false; problem: AiProblem; detail?: string };

const TIMEOUT_MS = 20_000;
// A model that thinks or writes a whole week takes its time.
const ANSWER_TIMEOUT_MS = 120_000;
// So many models are tried when one refuses the question, as not every model takes it in the same form.
const TEST_MODELS = 3;
const MAX_DETAIL = 160;
// A test needs no real answer; a few tokens are the least some models take.
const TEST_TOKENS = 16;

const HTTP_UNAUTHORIZED = 401;
const HTTP_PAYMENT_REQUIRED = 402;
const HTTP_FORBIDDEN = 403;
const HTTP_TOO_MANY = 429;
const HTTP_SERVER_ERROR = 500;

/**
 * Tidies an address the user typed.
 * @param typed - The address as typed
 * @returns The address without a slash at the end, or null unless it is an https address. Without https the key could be read on the way
 */
export const cleanAddress = (typed: string): string | null => {
    const address = typed.trim().replace(/\/+$/, '');
    try {
        const { protocol, username, password, search, hash } = new URL(address);
        return protocol === 'https:' && !username && !password && !search && !hash ? address : null;
    } catch {
        return null;
    }
};

const problemOf = (status: number): AiProblem => {
    if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return 'key';
    if (status === HTTP_PAYMENT_REQUIRED) return 'credit';
    if (status === HTTP_TOO_MANY || status >= HTTP_SERVER_ERROR) return 'busy';
    return 'refused';
};

// What the provider says is wrong, short enough to show and never with the key in it.
const detailOf = async (response: Response, key: string): Promise<string> => {
    let said = '';
    try {
        const body = await response.json() as { error?: unknown; message?: unknown } | null;
        const error = body?.error;
        const text = typeof error === 'object' && error !== null ? (error as { message?: unknown }).message : error ?? body?.message;
        if (typeof text === 'string') said = key ? text.split(key).join('…') : text;
    } catch {
        // No JSON: the status alone has to do.
    }
    return [String(response.status), said.slice(0, MAX_DETAIL)].filter(Boolean).join(': ');
};

const call = async (access: AiAccess, path: string, body?: unknown, timeout = TIMEOUT_MS, cancel?: AbortSignal): Promise<AiResult<unknown>> => {
    const address = cleanAddress(access.address);
    if (!address) return { ok: false, problem: 'address' };
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), timeout);
    const handleCancel = (): void => stop.abort();
    cancel?.addEventListener('abort', handleCancel);
    if (cancel?.aborted) stop.abort();
    try {
        const response = await fetch(`${address}${path}`, {
            method: body === undefined ? 'GET' : 'POST',
            headers: {
                Authorization: `Bearer ${access.key}`,
                // The browser writes the type of a form itself, with the boundary between its parts.
                ...(body === undefined || body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
            },
            ...(body === undefined ? {} : { body: body instanceof FormData ? body : JSON.stringify(body) }),
            // The key must not follow a redirect to another address, and no cookies go along.
            redirect: 'error',
            credentials: 'omit',
            signal: stop.signal,
        });
        if (!response.ok) return { ok: false, problem: problemOf(response.status), detail: await detailOf(response, access.key) };
        return { ok: true, value: await response.json() as unknown };
    } catch {
        // No network, a wrong address, or a provider that takes no calls from web pages: a browser does not say which.
        return { ok: false, problem: 'offline' };
    } finally {
        clearTimeout(timer);
        cancel?.removeEventListener('abort', handleCancel);
    }
};

/**
 * The models of the provider.
 * @param access - Its address and key
 * @returns The models, or why there are none
 */
export const fetchModels = async (access: AiAccess): Promise<AiResult<AiModel[]>> => {
    const answer = await call(access, '/models');
    if (!answer.ok) return answer;
    const models = readModels(answer.value);
    return models.length > 0 ? { ok: true, value: models } : { ok: false, problem: 'refused' };
};

/**
 * Tests a key with the smallest question there is, which costs a fraction of a cent. The list of models alone
 * proves nothing: NEAR AI gives it to everybody, whatever the key.
 * @param access - The provider's address, the key and the model chosen, if any
 * @returns The provider's models when the key works, or what is wrong
 */
export const testAccess = async (access: AiAccess): Promise<AiResult<AiModel[]>> => {
    const models = await fetchModels(access);
    if (!models.ok) return models;
    const chosen = models.value.filter(({ id }) => id === access.chatModel);
    let last: AiResult<AiModel[]> = { ok: false, problem: 'refused' };
    for (const { id } of [...chosen, ...testModels(models.value).slice(0, TEST_MODELS)]) {
        const answer = await call(access, '/chat/completions', { model: id, messages: [{ role: 'user', content: 'Hi' }], max_tokens: TEST_TOKENS });
        if (answer.ok) return models;
        last = answer;
        // Anything but a refused question holds for every model.
        if (answer.problem !== 'refused') break;
    }
    return last;
};

/** A tool the AI wants to use, in the OpenAI format. */
export interface ToolCall {
    id: string;
    type: 'function';
    function: { name: string; arguments: string };
}

/** A part of what the user sends: words, or a photo as a data address. */
export type ContentPart = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } };

/** A message of the conversation, in the OpenAI format. */
export type ChatMessage =
    | { role: 'system'; content: string }
    | { role: 'user'; content: string | ContentPart[] }
    | { role: 'assistant'; content: string | null; tool_calls?: ToolCall[] }
    | { role: 'tool'; content: string; tool_call_id: string };

/** The tokens of a request. */
export interface TokenUse {
    input: number;
    /** How many of the input the provider still had from a request before. */
    cachedInput: number;
    output: number;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const countIn = (value: unknown): number => (typeof value === 'number' && value > 0 ? value : 0);

const isToolCall = (value: unknown): value is ToolCall =>
    isObject(value) && typeof value.id === 'string' && isObject(value.function) && typeof value.function.name === 'string' && typeof value.function.arguments === 'string';

/**
 * Asks the chosen model for the next message.
 * @param access - The provider's address, the key and the model
 * @param request - The conversation with the system message, and the tools
 * @param request.messages - See above
 * @param request.tools - See above
 * @param signal - Cancels the request
 * @returns The message and the tokens it took, or what is wrong
 */
export const askModel = async (
    access: AiAccess, request: { messages: readonly ChatMessage[]; tools: readonly FunctionTool[] }, signal: AbortSignal,
): Promise<AiResult<{ message: Extract<ChatMessage, { role: 'assistant' }>; used: TokenUse }>> => {
    const { messages, tools } = request;
    // Not every provider takes an empty list of tools.
    const answer = await call(access, '/chat/completions', { model: access.chatModel, messages, ...(tools.length > 0 ? { tools } : {}) }, ANSWER_TIMEOUT_MS, signal);
    if (!answer.ok) return answer;
    const body = isObject(answer.value) ? answer.value : {};
    const [choice] = Array.isArray(body.choices) ? body.choices as unknown[] : [];
    const message = isObject(choice) && isObject(choice.message) ? choice.message : null;
    if (!message) return { ok: false, problem: 'refused' };
    const calls = Array.isArray(message.tool_calls) ? message.tool_calls.filter(isToolCall) : [];
    const usage = isObject(body.usage) ? body.usage : {};
    const input = countIn(usage.prompt_tokens);
    const cachedInput = isObject(usage.prompt_tokens_details) ? countIn(usage.prompt_tokens_details.cached_tokens) : 0;
    return {
        ok: true,
        value: {
            // Only what the format needs goes back with the next request.
            message: {
                role: 'assistant', content: typeof message.content === 'string' ? message.content : null,
                ...(calls.length > 0 ? { tool_calls: calls.map(({ id, function: { name, arguments: args } }) => ({ id, type: 'function' as const, function: { name, arguments: args } })) } : {}),
            },
            used: { input, cachedInput: Math.min(cachedInput, input), output: countIn(usage.completion_tokens) },
        },
    };
};

/** What a transcription is made from. */
export interface SpeechRequest {
    /** The model that hears, see `hearingModel`. */
    model: string;
    audio: Blob;
    /** The language spoken, as 'de', which makes short sentences far more reliable. */
    language: string;
}

/**
 * Turns speech into text. The recording goes to the provider and is kept nowhere by the app.
 * @param access - The provider's address and key
 * @param request - See {@link SpeechRequest}
 * @param signal - Cancels the request
 * @returns What was said, '' when nothing was understood, or what is wrong
 */
export const transcribe = async (access: AiAccess, { model, audio, language }: SpeechRequest, signal: AbortSignal): Promise<AiResult<string>> => {
    const form = new FormData();
    // The provider tells the format by the file's ending; iPhones record mp4, other browsers webm.
    form.append('file', audio, audio.type.includes('mp4') ? 'speech.mp4' : 'speech.webm');
    form.append('model', model);
    form.append('language', language);
    const answer = await call(access, '/audio/transcriptions', form, ANSWER_TIMEOUT_MS, signal);
    if (!answer.ok) return answer;
    return { ok: true, value: isObject(answer.value) && typeof answer.value.text === 'string' ? answer.value.text.trim() : '' };
};
