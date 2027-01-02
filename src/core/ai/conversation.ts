// One turn of the AI chat (#559): the user says something, the AI answers, using the app's tools on the way.
import type { AiAccess } from '@core/storage';
import { TOKENS_PER_PRICE } from './models';
import type { AiModel } from './models';
import { askModel } from './provider';
import type { AiProblem, ChatMessage, TokenUse, ToolCall } from './provider';
import type { ToolAnswer, Toolbox } from './toolbox';
import { OPEN_TOOLS, functionsFor, groupsIn, needsConsent } from './toolGroups';
import type { ListedTool, ToolGroup } from './toolGroups';

/** The most requests in one turn. A plan of a whole week stays well below; beyond it the AI runs in circles. */
export const MAX_ROUNDS = 16;
// A longer answer of a tool is cut, as it costs with every further request.
const MAX_TOOL_ANSWER = 40_000;

/** Something the AI wants to do or has done. */
export interface ToolUse {
    tool: ListedTool;
    args: Record<string, unknown>;
}

/** A change the turn made. */
export interface MadeChange extends ToolUse {
    /** What the tool answered. */
    answer: string;
}

/** How a turn ended. */
export type TurnEnd = 'answered' | 'cancelled' | 'tooLong' | AiProblem;

/** What came of a turn. */
export interface Turn {
    end: TurnEnd;
    /** What the AI said; '' unless it answered. */
    text: string;
    /** The conversation to go on with. After a turn that did not end with an answer it is the one before. */
    history: readonly ChatMessage[];
    /** What was changed, also in a turn that was cancelled or failed half-way. */
    changes: readonly MadeChange[];
    /** What the turn cost in US dollars, also when it failed or was cancelled half-way, or null where the provider tells no prices. */
    dollars: number | null;
}

/** What a turn works with. */
export interface TurnOptions {
    access: AiAccess;
    /** What a million tokens cost. */
    price: AiModel['price'];
    /** The system message, see `systemPrompt`. */
    system: string;
    toolbox: Toolbox;
    callTool: (name: string, args: Record<string, unknown>) => Promise<ToolAnswer>;
    /** The conversation so far, without the system message. */
    history: readonly ChatMessage[];
    /** What the user says; may be '' with a photo. */
    text: string;
    /** A photo that goes with it, as a data address. */
    photo?: string;
    /** Asks the user before something is deleted or overwritten. */
    confirm: (use: ToolUse) => Promise<boolean>;
    /** Cancels the turn: no further request and no further tool. */
    signal: AbortSignal;
}

const readArgs = (text: string): Record<string, unknown> | null => {
    try {
        const args: unknown = JSON.parse(text === '' ? '{}' : text);
        return typeof args === 'object' && args !== null && !Array.isArray(args) ? args as Record<string, unknown> : null;
    } catch {
        return null;
    }
};

const costOf = (price: AiModel['price'], { input, cachedInput, output }: TokenUse): number | null => {
    if (!price) return null;
    const freshInput = input - cachedInput;
    return (freshInput * price.input + cachedInput * (price.cachedInput ?? price.input) + output * price.output) / TOKENS_PER_PRICE;
};

const lastTurnStart = (history: readonly ChatMessage[]): number => Math.max(0, history.map(({ role }) => role).lastIndexOf('user'));

const PHOTO_ALONE = '(A photo without words. If it shows something I eat or drink, log it.)';

const messageOf = (text: string, photo: string | undefined): ChatMessage =>
    ({ role: 'user', content: photo ? [{ type: 'text', text: text || PHOTO_ALONE }, { type: 'image_url', image_url: { url: photo } }] : text });

const withoutPhoto = (message: ChatMessage): ChatMessage =>
    (message.role === 'user' && typeof message.content !== 'string' ? { ...message, content: message.content.map(part => (part.type === 'text' ? part.text : '(photo)')).join(' ') } : message);

// Of older turns only what was said stays: photos and what the tools answered are out of date soon, and are paid for again each time.
const saidOnly = (history: readonly ChatMessage[]): ChatMessage[] =>
    history.filter(message => message.role === 'user' || (message.role === 'assistant' && !message.tool_calls)).map(withoutPhoto);

/**
 * Runs a turn to its end.
 * @param options - See {@link TurnOptions}
 * @returns What came of it
 */
export const runTurn = async (options: TurnOptions): Promise<Turn> => {
    const { access, price, system, toolbox, history, text, photo, confirm, signal } = options;
    const messages: ChatMessage[] = [...saidOnly(history.slice(0, lastTurnStart(history))), ...history.slice(lastTurnStart(history)), messageOf(text, photo)];
    const open = new Set<ToolGroup>();
    const changes: MadeChange[] = [];
    const used: TokenUse = { input: 0, cachedInput: 0, output: 0 };
    const finish = (end: TurnEnd, answer = ''): Turn =>
        ({ end, text: answer, history: end === 'answered' ? messages : history, changes, dollars: costOf(price, used) });

    // What a call answers to the AI.
    const run = async ({ function: { name, arguments: argText } }: ToolCall): Promise<string> => {
        const args = readArgs(argText);
        if (!args) return 'Error: the arguments are not a JSON object.';
        if (name === OPEN_TOOLS) {
            const groups = groupsIn(args);
            for (const group of groups) open.add(group);
            return groups.length > 0 ? `Opened: ${groups.join(', ')}. You have these tools now.` : 'Error: no such group.';
        }
        const tool = toolbox.tools.find(candidate => candidate.name === name);
        if (!tool) return `Error: there is no tool ${name}.`;
        if (needsConsent(tool) && !await confirm({ tool, args })) return 'The user said no. Nothing was changed.';
        // Cancelled while the question was open.
        if (signal.aborted) return 'Cancelled.';
        const answer = await options.callTool(name, args);
        if (!answer.isError && tool.annotations?.readOnlyHint !== true) changes.push({ tool, args, answer: answer.text });
        const shown = answer.text.length > MAX_TOOL_ANSWER ? `${answer.text.slice(0, MAX_TOOL_ANSWER)}… (cut, ask for less)` : answer.text;
        return answer.isError ? `Error: ${shown}` : shown;
    };

    for (let round = 0; round < MAX_ROUNDS; round++) {
        const answer = await askModel(access, { messages: [{ role: 'system', content: system }, ...messages], tools: functionsFor(toolbox.tools, open) }, signal);
        if (signal.aborted) return finish('cancelled');
        if (!answer.ok) return finish(answer.problem);
        used.input += answer.value.used.input;
        used.cachedInput += answer.value.used.cachedInput;
        used.output += answer.value.used.output;
        const { message } = answer.value;
        messages.push(message);
        if (!message.tool_calls || message.tool_calls.length === 0) return finish('answered', message.content ?? '');
        // One after the other: a later one may build on what an earlier one changed.
        for (const call of message.tool_calls) {
            const content = await run(call);
            if (signal.aborted) return finish('cancelled');
            messages.push({ role: 'tool', tool_call_id: call.id, content });
        }
    }
    return finish('tooLong');
};
