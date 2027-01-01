import { callTool, openToolbox } from './toolbox';
import { systemPrompt } from './persona';

const fetchMock = jest.fn();
const result = (value: unknown): unknown => ({ ok: true, status: 200, type: 'basic', json: async () => ({ jsonrpc: '2.0', id: 1, result: value }) });

beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
});

describe('toolbox (#559)', () => {
    it('loads the tools with their instructions', async () => {
        const water = { name: 'log_water', description: 'Water', inputSchema: { type: 'object' } };
        fetchMock.mockResolvedValueOnce(result({ instructions: 'Plan well.' })).mockResolvedValueOnce(result({ tools: [water, { name: 'broken' }] }));
        expect(await openToolbox()).toEqual({ ok: true, value: { instructions: 'Plan well.', tools: [water] } });
        expect(fetchMock).toHaveBeenCalledWith('/api/tools', expect.objectContaining({ method: 'POST', credentials: 'same-origin', redirect: 'manual' }));
    });

    it('says why there are none', async () => {
        fetchMock.mockRejectedValue(new TypeError('offline'));
        expect(await openToolbox()).toEqual({ ok: false, problem: 'offline' });
        fetchMock.mockResolvedValue({ ok: false, status: 401, type: 'basic' });
        expect(await openToolbox()).toEqual({ ok: false, problem: 'signedOut' });
        fetchMock.mockResolvedValue({ ok: false, status: 503, type: 'basic', json: async () => ({ error: 'not-configured' }) });
        expect(await openToolbox()).toEqual({ ok: false, problem: 'tools' });
    });

    it('hands on what a tool answers, its refusals and a lost connection', async () => {
        fetchMock.mockResolvedValueOnce(result({ content: [{ type: 'text', text: '{"a":1}' }], isError: false }));
        expect(await callTool('log_water', { add: 1 })).toEqual({ text: '{"a":1}', isError: false });
        fetchMock.mockResolvedValueOnce(result({ content: [{ type: 'text', text: 'No.' }], isError: true }));
        expect(await callTool('log_water', {})).toEqual({ text: 'No.', isError: true });
        fetchMock.mockRejectedValueOnce(new TypeError('offline'));
        expect(await callTool('log_water', {})).toMatchObject({ isError: true, text: expect.stringContaining('not known whether it ran') as string });
    });
});

describe('systemPrompt', () => {
    it('knows the time, the language and the user\'s notes', () => {
        const text = systemPrompt({ language: 'de', now: '2027-01-01T17:30+01:00', instructions: 'Mornings: muesli.' });
        for (const part of ['2027-01-01T17:30+01:00', 'German', 'Mornings: muesli.', 'chameleon']) expect(text).toContain(part);
    });
});
