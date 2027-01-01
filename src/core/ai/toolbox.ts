// The app's tools for the AI chat, run on the server as Claude's are (#559): one set of rules for both. The
// chat works on the account's data, so it needs the web app and its login.
import type { ListedTool } from './toolGroups';

const TOOLS_PATH = '/api/tools';

/** Why the tools cannot be used. */
export type ToolboxProblem = 'offline' | 'signedOut' | 'tools';

/** The tools and what to know about them. */
export interface Toolbox {
    /** How to work with the user's data, with their own planning notes. */
    instructions: string;
    tools: readonly ListedTool[];
}

/** What a tool answered. */
export interface ToolAnswer {
    /** Its answer, or why it refused, for the AI. */
    text: string;
    isError: boolean;
}

type Answer<Value> = { ok: true; value: Value } | { ok: false; problem: ToolboxProblem };

const HTTP_UNAUTHORIZED = 401;
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

const send = async (method: string, params: Record<string, unknown> = {}): Promise<Answer<Record<string, unknown>>> => {
    let response: Response;
    try {
        response = await fetch(TOOLS_PATH, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
            // As the sync: with the login, and without following it to its sign-in page.
            credentials: 'same-origin', cache: 'no-store', redirect: 'manual',
        });
    } catch {
        return { ok: false, problem: 'offline' };
    }
    if (response.type === 'opaqueredirect' || response.status === HTTP_UNAUTHORIZED) return { ok: false, problem: 'signedOut' };
    try {
        const body: unknown = await response.json();
        return isObject(body) && isObject(body.result) ? { ok: true, value: body.result } : { ok: false, problem: 'tools' };
    } catch {
        return { ok: false, problem: response.ok ? 'signedOut' : 'tools' };
    }
};

const isTool = (value: unknown): value is ListedTool =>
    isObject(value) && typeof value.name === 'string' && typeof value.description === 'string' && isObject(value.inputSchema);

/**
 * Loads the tools.
 * @returns The tools and their instructions, or why there are none
 */
export const openToolbox = async (): Promise<Answer<Toolbox>> => {
    const [start, list] = await Promise.all([send('initialize'), send('tools/list')]);
    if (!start.ok) return start;
    if (!list.ok) return list;
    const tools = Array.isArray(list.value.tools) ? list.value.tools.filter(isTool) : [];
    if (tools.length === 0) return { ok: false, problem: 'tools' };
    return { ok: true, value: { instructions: typeof start.value.instructions === 'string' ? start.value.instructions : '', tools } };
};

/**
 * Runs a tool.
 * @param name - Which one
 * @param args - Its arguments
 * @returns What it answered. A failure is an answer too, so that the AI can tell the user
 */
export const callTool = async (name: string, args: Record<string, unknown>): Promise<ToolAnswer> => {
    const answer = await send('tools/call', { name, arguments: args });
    if (!answer.ok) return { text: `The tool could not be reached (${answer.problem}). It is not known whether it ran.`, isError: true };
    const [first] = Array.isArray(answer.value.content) ? answer.value.content as unknown[] : [];
    return { text: isObject(first) && typeof first.text === 'string' ? first.text : '', isError: answer.value.isError === true };
};
