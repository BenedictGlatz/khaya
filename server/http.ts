/** Small helpers for the JSON answers of the functions. */

/** HTTP status codes the functions answer with. */
export const HTTP = {
    ok: 200,
    created: 201,
    found: 302,
    accepted: 202,
    badRequest: 400,
    unauthorized: 401,
    forbidden: 403,
    methodNotAllowed: 405,
    payloadTooLarge: 413,
    notConfigured: 503,
} as const;

/**
 * A JSON response that no browser or proxy keeps a copy of.
 * @param status - The HTTP status
 * @param body - Anything JSON can hold
 * @returns The response
 */
export const json = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });

/**
 * The answer while the database or the login settings are missing.
 * @returns A 503 response saying so
 */
export const notConfigured = (): Response =>
    json(HTTP.notConfigured, { error: 'not-configured' });
