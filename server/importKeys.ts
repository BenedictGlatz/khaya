/**
 * The personal key an iOS Shortcut sends instead of the Access login, which
 * a Shortcut cannot pass. A key is 32 random bytes; the database keeps only
 * its SHA-256 hash, so a leaked database copy holds no usable key.
 */
import { bytesToBase64Url } from './base64url';
import { accessUser } from './accessAuth';
import type { KeyFetcher } from './accessAuth';
import type { ServerEnv } from './env';
import { HTTP, json, notConfigured } from './http';
import { ensureSchema } from './schema';

const KEY_BYTES = 32;

/**
 * A new random import key.
 * @returns The key, as base64url text
 */
export const newImportKey = (): string => bytesToBase64Url(crypto.getRandomValues(new Uint8Array(KEY_BYTES)));

/**
 * The hash a key is stored and looked up by.
 * @param key - The key as the Shortcut sends it
 * @returns The SHA-256 hash, as hex
 */
export const hashImportKey = async (key: string): Promise<string> => {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
    let hex = '';
    for (const byte of new Uint8Array(digest)) {
        hex += byte.toString(16).padStart(2, '0');
    }
    return hex;
};

/**
 * Whose key a request carries, from its `Authorization: Bearer <key>` header.
 * @param request - The incoming request
 * @param db - The D1 database
 * @returns The key owner's e-mail address, or null for a missing or unknown key
 */
export const importKeyUser = async (request: Request, db: D1Database): Promise<string | null> => {
    const match = /^Bearer\s+(\S+)$/.exec(request.headers.get('Authorization') ?? '');
    if (!match?.[1]) return null;
    const row = await db
        .prepare('SELECT user FROM import_keys WHERE key_hash = ?')
        .bind(await hashImportKey(match[1]))
        .first<{ user: string }>();
    return row?.user ?? null;
};

/**
 * POST /api/import-key, behind the Access login: makes a new key for the
 * signed-in user and turns off the old one. The key is shown once, never again.
 * @param request - The incoming request
 * @param env - The function's environment
 * @param fetchKeys - Where the Access public keys come from; replaced in tests
 * @returns 201 with `{ key }`, 401 without a login, 503 before the setup
 */
export const createImportKey = async (request: Request, env: ServerEnv, fetchKeys?: KeyFetcher): Promise<Response> => {
    if (!env.DB || !env.ACCESS_AUD || !env.ACCESS_TEAM_DOMAIN) return notConfigured();
    const user = await accessUser(request, env, fetchKeys);
    if (!user) return json(HTTP.unauthorized, { error: 'not-signed-in' });

    await ensureSchema(env.DB);
    const key = newImportKey();
    await env.DB.batch([
        env.DB.prepare('DELETE FROM import_keys WHERE user = ?').bind(user),
        env.DB
            .prepare('INSERT INTO import_keys (key_hash, user, created_at) VALUES (?, ?, ?)')
            .bind(await hashImportKey(key), user, new Date().toISOString()),
    ]);
    return json(HTTP.created, { key });
};
