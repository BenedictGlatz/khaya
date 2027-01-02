import type { AiAccess } from '@core/storage';
import { MAX_ROUNDS, runTurn } from './conversation';
import type { TurnOptions } from './conversation';
import type { ListedTool } from './toolGroups';

const ACCESS: AiAccess = { address: 'https://ai.example.com/v1', key: 'secret', chatModel: 'm', imageModel: null };
const tool = (name: string, annotations?: ListedTool['annotations']): ListedTool => ({ name, title: name, description: name, inputSchema: { type: 'object' }, annotations });
const TOOLS = [tool('get_day', { readOnlyHint: true }), tool('log_water', { readOnlyHint: false, destructiveHint: false }), tool('delete_day_entry', { readOnlyHint: false, destructiveHint: true }), tool('set_meal', { destructiveHint: true })];

const fetchMock = jest.fn();
const callTool = jest.fn();
const confirm = jest.fn();
const says = (content: string | null, calls: [string, unknown][] = []): unknown => ({
    ok: true, status: 200, json: async () => ({
        choices: [{ message: { role: 'assistant', content, extra: 1, tool_calls: calls.map(([name, args], index) => ({ id: `c${index}`, type: 'function', function: { name, arguments: typeof args === 'string' ? args : JSON.stringify(args) } })) } }],
        usage: { prompt_tokens: 1000, completion_tokens: 100 },
    }),
});
const sent = (request: number) => JSON.parse((fetchMock.mock.calls[request] as [string, RequestInit])[1].body as string) as
    { model: string; messages: { role: string; content: string }[]; tools: { function: { name: string } }[] };
const turn = (options: Partial<TurnOptions> = {}) => runTurn({
    access: ACCESS, price: { input: 1, output: 10 }, system: 'You are.', toolbox: { instructions: '', tools: TOOLS }, callTool, history: [], text: 'Two glasses', confirm,
    signal: new AbortController().signal, ...options,
});

beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
    callTool.mockReset().mockResolvedValue({ text: '{"glasses":2}', isError: false });
    confirm.mockReset().mockResolvedValue(true);
});

describe('runTurn (#559)', () => {
    it('uses a tool, answers, and adds the cost up', async () => {
        fetchMock.mockResolvedValueOnce(says(null, [['log_water', { add: 2 }]])).mockResolvedValueOnce(says('Caught.'));
        const result = await turn();
        expect(callTool).toHaveBeenCalledWith('log_water', { add: 2 });
        expect(confirm).not.toHaveBeenCalled();
        expect(result).toMatchObject({ end: 'answered', text: 'Caught.', changes: [{ args: { add: 2 }, answer: '{"glasses":2}' }] });
        expect(result.dollars).toBeCloseTo(0.004);
        expect(sent(0).messages[0]).toEqual({ role: 'system', content: 'You are.' });
        expect(sent(1).messages.at(-1)).toMatchObject({ role: 'tool', content: '{"glasses":2}' });
        // The system message is not part of what is kept.
        expect(result.history.map(({ role }) => role)).toEqual(['user', 'assistant', 'tool', 'assistant']);
    });

    it('takes the lower price for cached input only where the provider lists one', async () => {
        const cached = { ok: true, status: 200, json: async () => ({
            choices: [{ message: { role: 'assistant', content: 'Ok.' } }],
            usage: { prompt_tokens: 1000, completion_tokens: 100, prompt_tokens_details: { cached_tokens: 600 } },
        }) };
        fetchMock.mockResolvedValue(cached);
        expect((await turn()).dollars).toBeCloseTo(0.002);
        expect((await turn({ price: { input: 1, output: 10, cachedInput: 0.5 } })).dollars).toBeCloseTo(0.0017);
        expect((await turn({ price: { input: 1, output: 10, cachedInput: 0 } })).dollars).toBeCloseTo(0.0014);
        expect((await turn({ price: null })).dollars).toBeNull();
    });

    it('asks before something is deleted, and changes nothing after a no', async () => {
        confirm.mockResolvedValue(false);
        fetchMock.mockResolvedValueOnce(says(null, [['delete_day_entry', { entry: 'sauna' }]])).mockResolvedValueOnce(says('It stays.'));
        const result = await turn();
        expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ args: { entry: 'sauna' } }));
        expect(callTool).not.toHaveBeenCalled();
        expect(result.changes).toEqual([]);
        expect(sent(1).messages.at(-1)?.content).toContain('said no');
    });

    it('opens a group of tools only when it is asked for', async () => {
        fetchMock.mockResolvedValueOnce(says(null, [['open_tools', { groups: ['planning', 'nonsense'] }]])).mockResolvedValueOnce(says('Ready.'));
        await turn();
        const names = (request: number) => sent(request).tools.map(({ function: { name } }) => name);
        expect(names(0)).not.toContain('set_meal');
        expect(names(1)).toContain('set_meal');
        expect(callTool).not.toHaveBeenCalled();
    });

    it('tells the AI about wrong arguments, unknown tools and refusals', async () => {
        callTool.mockResolvedValue({ text: 'No such day.', isError: true });
        fetchMock.mockResolvedValueOnce(says(null, [['log_water', '{broken'], ['fly', {}], ['log_water', { add: 1 }]])).mockResolvedValueOnce(says('Hm.'));
        const result = await turn();
        expect(sent(1).messages.slice(-3).map(({ content }) => content.slice(0, 20))).toEqual(['Error: the arguments', 'Error: there is no t', 'Error: No such day.']);
        expect(result.changes).toEqual([]);
    });

    it('stops when it is cancelled, and says what was already changed', async () => {
        const stop = new AbortController();
        callTool.mockImplementation(async () => { stop.abort(); return { text: 'ok', isError: false }; });
        fetchMock.mockResolvedValueOnce(says(null, [['log_water', { add: 1 }], ['log_water', { add: 2 }]]));
        const before = [{ role: 'user' as const, content: 'Hi' }];
        const result = await turn({ signal: stop.signal, history: before });
        expect(callTool).toHaveBeenCalledTimes(1);
        expect(result).toMatchObject({ end: 'cancelled', text: '', history: before });
        expect(result.changes).toHaveLength(1);
        // The request before it has to be paid all the same.
        expect(result.dollars).toBeCloseTo(0.002);
    });

    it('does nothing when it was cancelled while it asked', async () => {
        const stop = new AbortController();
        confirm.mockImplementation(async () => { stop.abort(); return true; });
        fetchMock.mockResolvedValueOnce(says(null, [['delete_day_entry', {}]]));
        expect((await turn({ signal: stop.signal })).end).toBe('cancelled');
        expect(callTool).not.toHaveBeenCalled();
    });

    it('ends with the problem of the provider, and when it runs in circles', async () => {
        fetchMock.mockResolvedValueOnce({ ok: false, status: 402 });
        expect(await turn({ price: null })).toMatchObject({ end: 'credit', dollars: null, history: [] });
        fetchMock.mockReset().mockResolvedValueOnce(says(null, [['get_day', {}]])).mockResolvedValueOnce({ ok: false, status: 503 });
        const failed = await turn();
        expect(failed.end).toBe('busy');
        expect(failed.dollars).toBeCloseTo(0.002);
        fetchMock.mockReset().mockImplementation(async () => says(null, [['get_day', {}]]));
        expect((await turn()).end).toBe('tooLong');
        expect(fetchMock).toHaveBeenCalledTimes(MAX_ROUNDS);
    });

    it('sends a photo with the words, and only once more with the next question', async () => {
        fetchMock.mockImplementation(async () => says('About 700 kcal.'));
        const photo = 'data:image/jpeg;base64,AA';
        const parts = (text: string) => [{ type: 'text', text }, { type: 'image_url', image_url: { url: photo } }];
        const first = await turn({ text: 'Half of it', photo });
        expect(sent(0).messages.at(-1)?.content).toEqual(parts('Half of it'));
        const second = await turn({ text: 'With cheese', history: first.history });
        expect(sent(1).messages[1]?.content).toEqual(parts('Half of it'));
        await turn({ text: 'And now?', history: second.history });
        expect(sent(2).messages[1]?.content).toBe('Half of it (photo)');
        await turn({ text: '', photo });
        expect(JSON.stringify(sent(3).messages.at(-1))).toContain('without words');
    });

    it('sends what tools answered only from the turn before', async () => {
        fetchMock.mockImplementation(async () => says('Ok.'));
        const used = (id: string) => [
            { role: 'user' as const, content: `ask ${id}` }, { role: 'assistant' as const, content: null, tool_calls: [{ id, type: 'function' as const, function: { name: 'get_day', arguments: '{}' } }] },
            { role: 'tool' as const, tool_call_id: id, content: 'a day' }, { role: 'assistant' as const, content: `said ${id}` },
        ];
        await turn({ history: [...used('1'), ...used('2')] });
        expect(sent(0).messages.map(({ role }) => role)).toEqual(['system', 'user', 'assistant', 'user', 'assistant', 'tool', 'assistant', 'user']);
    });
});
