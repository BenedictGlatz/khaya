import type { AiAccess } from '@core/storage';
import { cleanAddress, fetchModels, modelsFor, testAccess } from '.';
import { cheapestModel, readModels } from './models';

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

    it('offers for the chat what reads photos and calls tools, for pictures what calls tools', () => {
        const models = readModels(LIST);
        expect(modelsFor(models, 'chat').map(({ id }) => id)).toEqual(['b']);
        expect(modelsFor(models, 'images').map(({ id }) => id)).toEqual(['a', 'b']);
        // A provider that only lists names: nothing is known, so nothing is left out.
        expect(modelsFor(readModels({ data: [{ id: 'x' }] }), 'chat')).toHaveLength(1);
    });

    it('finds the cheapest', () => {
        expect(cheapestModel(readModels(LIST))?.id).toBe('c');
        expect(cheapestModel([])).toBeNull();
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
        expect(JSON.parse(request.body as string)).toMatchObject({ model: 'c' });
    });

    it.each([[401, 'key'], [403, 'key'], [402, 'credit'], [429, 'busy'], [500, 'busy'], [404, 'refused']])('says what %i means', async (status, problem) => {
        fetchMock.mockResolvedValueOnce(answer(200, LIST)).mockResolvedValueOnce(answer(status));
        expect(await testAccess({ ...ACCESS, chatModel: 'b' })).toEqual({ ok: false, problem });
        expect(JSON.parse((fetchMock.mock.calls[1] as [string, RequestInit])[1].body as string)).toMatchObject({ model: 'b' });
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
