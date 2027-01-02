import type { AiAccess } from '@core/storage';
import { cleanAddress, fetchModels, modelsFor, testAccess } from '.';
import { readModels, testModels } from './models';

const ACCESS: AiAccess = { address: 'https://ai.example.com/v1/', key: 'secret', chatModel: null, imageModel: null };
const model = (id: string, input: string[], features: string[], price?: number) => ({
    id, name: id.toUpperCase(), input_modalities: input, supported_features: features, ...(price === undefined ? {} : { pricing: { input: price, output: price } }),
});
const LIST = { data: [
    model('b', ['text', 'image'], ['tools'], 2), model('a', ['text'], ['tools'], 1), model('c', ['text', 'image'], [], 0.5),
    { ...model('old', ['text', 'image'], ['tools']), is_ready: false }, { name: 'without an id' }, null,
] };

const fetchMock = jest.fn();
const answer = (status: number, body: unknown = {}): unknown => ({ ok: status < 400, status, json: async () => body });

beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
});

describe('models', () => {
    it('reads the list, without models that are not ready or have no id', () => {
        expect(readModels(LIST).map(({ id, price }) => [id, price?.input])).toEqual([['a', 1], ['b', 2], ['c', 0.5]]);
        expect(readModels({ error: 'x' })).toEqual([]);
    });

    it('reads the price for cached input, which is listed for a single token', () => {
        const priceWith = (input_cache_read: unknown) => readModels({ data: [{ id: 'x', pricing: { input: 0.17, output: 1, input_cache_read } }] })[0]?.price;
        expect(priceWith('0.000000035')?.cachedInput).toBeCloseTo(0.035);
        expect(priceWith('0')?.cachedInput).toBe(0);
        for (const unknown of [undefined, null, '', 'free', '-1']) expect(priceWith(unknown)).toEqual({ input: 0.17, output: 1 });
    });

    it('offers for the chat what reads photos and calls tools, for pictures what calls tools', () => {
        const models = readModels(LIST);
        expect(modelsFor(models, 'chat').map(({ id }) => id)).toEqual(['b']);
        expect(modelsFor(models, 'images').map(({ id }) => id)).toEqual(['a', 'b']);
        // A provider that only lists names: nothing is known, so nothing is left out.
        expect(modelsFor(readModels({ data: [{ id: 'x' }] }), 'chat')).toHaveLength(1);
    });

    it('tests with the cheapest that can chat, not with the cheapest of all', () => {
        const listens = { ...model('whisper', ['audio'], [], 0.01), output_modalities: ['text'] };
        const draws = { ...model('painter', ['text', 'image'], ['tools'], 0.02), output_modalities: ['image'] };
        const dear = model('z', ['text', 'image'], ['tools'], 9);
        expect(testModels(readModels({ data: [...LIST.data, listens, draws, dear] })).map(({ id }) => id)).toEqual(['b', 'z']);
    });
});

describe('cleanAddress', () => {
    it('takes https only, without a login or a query', () => {
        expect(cleanAddress(' https://ai.example.com/v1/ ')).toBe('https://ai.example.com/v1');
        for (const wrong of ['', 'ai.example.com', 'http://ai.example.com', 'https://me:pw@ai.example.com', 'https://ai.example.com/?a=1']) expect(cleanAddress(wrong)).toBeNull();
    });
});

describe('testAccess', () => {
    it('asks the cheapest model a tiny question, since the list alone proves nothing', async () => {
        fetchMock.mockResolvedValueOnce(answer(200, LIST)).mockResolvedValueOnce(answer(200));
        expect(await testAccess(ACCESS)).toMatchObject({ ok: true });
        const [address, request] = fetchMock.mock.calls[1] as [string, RequestInit];
        expect(address).toBe('https://ai.example.com/v1/chat/completions');
        expect(request).toMatchObject({ method: 'POST', redirect: 'error', credentials: 'omit', headers: { Authorization: 'Bearer secret' } });
        expect(JSON.parse(request.body as string)).toMatchObject({ model: 'b' });
    });

    it.each([[401, 'key'], [403, 'key'], [402, 'credit'], [429, 'busy'], [500, 'busy'], [404, 'refused']])('says what %i means', async (status, problem) => {
        fetchMock.mockResolvedValueOnce(answer(200, LIST)).mockResolvedValue(answer(status));
        expect(await testAccess({ ...ACCESS, chatModel: 'b' }))
            .toMatchObject({ ok: false, problem });
        expect(JSON.parse((fetchMock.mock.calls[1] as [string, RequestInit])[1].body as string)).toMatchObject({ model: 'b' });
    });

    it('tries the next model when one refuses, and repeats what the provider says without the key', async () => {
        const list = { data: [model('b', ['text', 'image'], ['tools'], 2), model('d', ['text', 'image'], ['tools'], 3)] };
        fetchMock.mockResolvedValueOnce(answer(200, list)).mockResolvedValueOnce(answer(400)).mockResolvedValueOnce(answer(200));
        expect(await testAccess(ACCESS)).toMatchObject({ ok: true });
        fetchMock.mockReset().mockResolvedValueOnce(answer(200, list)).mockResolvedValue(answer(400, { error: { message: 'No such thing for secret' } }));
        expect(await testAccess(ACCESS)).toEqual({ ok: false, problem: 'refused', detail: '400: No such thing for …' });
        expect(fetchMock).toHaveBeenCalledTimes(3);
    });

    it('sends nothing to a wrong address, and tells when there is no answer', async () => {
        expect(await fetchModels({ ...ACCESS, address: 'http://ai.example.com' })).toEqual({ ok: false, problem: 'address' });
        expect(fetchMock).not.toHaveBeenCalled();
        fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
        expect(await fetchModels(ACCESS)).toEqual({ ok: false, problem: 'offline' });
        fetchMock.mockResolvedValueOnce(answer(200, {}));
        expect(await fetchModels(ACCESS)).toEqual({ ok: false, problem: 'refused' });
    });
});
