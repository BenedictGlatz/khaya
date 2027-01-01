// Calls to the AI provider the user chose, straight from the device (#559, ADR 0087). The key goes into the
// request's header and nowhere else: no log, no error text and no server of ours sees it.
import type { AiAccess } from '@core/storage';
import { cheapestModel, readModels } from './models';
import type { AiModel } from './models';

/** Why the provider gave no answer. */
export type AiProblem = 'address' | 'offline' | 'key' | 'credit' | 'busy' | 'refused';

/** What came back: the value, or why there is none. */
export type AiResult<Value> = { ok: true; value: Value } | { ok: false; problem: AiProblem };

const TIMEOUT_MS = 20_000;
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

const call = async (access: AiAccess, path: string, body?: unknown): Promise<AiResult<unknown>> => {
    const address = cleanAddress(access.address);
    if (!address) return { ok: false, problem: 'address' };
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
    try {
        const response = await fetch(`${address}${path}`, {
            method: body === undefined ? 'GET' : 'POST',
            headers: {
                Authorization: `Bearer ${access.key}`,
                ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
            },
            ...(body === undefined ? {} : { body: JSON.stringify(body) }),
            // The key must not follow a redirect to another address, and no cookies go along.
            redirect: 'error',
            credentials: 'omit',
            signal: stop.signal,
        });
        if (!response.ok) return { ok: false, problem: problemOf(response.status) };
        return { ok: true, value: await response.json() as unknown };
    } catch {
        // No network, a wrong address, or a provider that takes no calls from web pages: a browser does not say which.
        return { ok: false, problem: 'offline' };
    } finally {
        clearTimeout(timer);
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
    const model = models.value.find(({ id }) => id === access.chatModel) ?? cheapestModel(models.value);
    const answer = await call(access, '/chat/completions', {
        model: model?.id, messages: [{ role: 'user', content: 'Hi' }], max_tokens: TEST_TOKENS,
    });
    return answer.ok ? models : answer;
};
