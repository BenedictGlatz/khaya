import { pullPage, pushRecords } from './syncApi';

const answer = (status: number, body: unknown, type: ResponseType = 'basic'): Response => ({
    status,
    ok: status >= 200 && status < 300,
    type,
    json: async () => {
        if (typeof body === 'string') throw new SyntaxError('not json');
        return body;
    },
}) as unknown as Response;

const mockFetch = (response: Response | Error): jest.Mock => {
    const fetchMock = jest.fn(async () => {
        if (response instanceof Error) throw response;
        return response;
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    return fetchMock;
};

describe('pullPage', () => {
    it('asks for the records after the cursor and reads the page', async () => {
        const fetchMock = mockFetch(answer(200, { user: 'me@example.org', records: [{ key: 'k', part: '', value: 'v', updatedAt: 1 }], cursor: 4, more: false }));
        const result = await pullPage(3);
        expect(fetchMock).toHaveBeenCalledWith('/api/sync?since=3', expect.objectContaining({ redirect: 'manual', cache: 'no-store' }));
        expect(result).toEqual({ ok: true, value: { user: 'me@example.org', records: [{ key: 'k', part: '', value: 'v', updatedAt: 1 }], cursor: 4, more: false } });
    });

    it.each([
        ['no network', new TypeError('Failed to fetch'), 'offline'],
        ['the login redirect', answer(0, null, 'opaqueredirect'), 'signed-out'],
        ['401', answer(401, { error: 'not-signed-in' }), 'signed-out'],
        ['the login page instead of JSON', answer(200, '<html>'), 'signed-out'],
        ['503', answer(503, { error: 'not-configured' }), 'not-configured'],
        ['500', answer(500, {}), 'failed'],
        ['a malformed page', answer(200, { user: 'x', records: [{ key: 1 }], cursor: 1, more: false }), 'failed'],
    ])('names the problem for %s', async (_name, response, problem) => {
        mockFetch(response);
        expect(await pullPage(0)).toEqual({ ok: false, problem });
    });
});

describe('pushRecords', () => {
    it('posts the records and reads the rejected ones', async () => {
        const fetchMock = mockFetch(answer(200, { user: 'me@example.org', rejected: [] }));
        const records = [{ key: '@fit_fuel_x', part: '', value: null, updatedAt: 5 }];
        expect(await pushRecords(records)).toEqual({ ok: true, value: { user: 'me@example.org', rejected: [] } });
        expect(fetchMock).toHaveBeenCalledWith('/api/sync', expect.objectContaining({ method: 'POST', body: JSON.stringify({ records }) }));
    });
});
