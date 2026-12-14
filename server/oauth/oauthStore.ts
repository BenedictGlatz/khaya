/**
 * What the OAuth server keeps in D1 (ADR 0017): the registered clients, the
 * sign-ins waiting at GitHub, the one-time codes, and the tokens. Codes and
 * tokens are kept only as SHA-256 hashes, so a copy of the database holds
 * nothing that signs anyone in.
 */
import { bytesToBase64Url } from '../base64url';
import { hashImportKey } from '../importKeys';

/** How long things live, in milliseconds. */
export const LIFETIME = {
    pending: 10 * 60 * 1000,
    code: 60 * 1000,
    accessToken: 60 * 60 * 1000,
    refreshToken: 30 * 24 * 60 * 60 * 1000,
} as const;

const SECRET_BYTES = 32;

/** A token's kind. */
export type TokenKind = 'access' | 'refresh';

/**
 * A new random secret: a code, a token, a state or a client id.
 * @returns 32 random bytes as base64url text
 */
export const newSecret = (): string => bytesToBase64Url(crypto.getRandomValues(new Uint8Array(SECRET_BYTES)));

/** The hash a secret is stored and looked up by (SHA-256, hex). */
export const hashSecret = hashImportKey;

/**
 * Whether a PKCE verifier belongs to a challenge (S256: base64url of its SHA-256).
 * @param verifier - The code_verifier the client sends with the code
 * @param challenge - The code_challenge it sent when the sign-in started
 * @returns True when they match
 */
export const verifierMatches = async (verifier: string, challenge: string): Promise<boolean> => {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    return bytesToBase64Url(new Uint8Array(digest)) === challenge;
};

/** A registered client. */
export interface OAuthClient {
    clientId: string;
    redirectUris: string[];
}

/**
 * Stores a registered client.
 * @param db - The D1 database
 * @param client - Its id and the addresses codes may be sent to
 * @param clientName - The name it gave, if any
 * @param now - The current time in milliseconds
 */
export const saveClient = async (db: D1Database, client: OAuthClient, clientName: string | null, now: number): Promise<void> => {
    await db
        .prepare('INSERT INTO oauth_clients (client_id, client_name, redirect_uris, created_at) VALUES (?, ?, ?, ?)')
        .bind(client.clientId, clientName, JSON.stringify(client.redirectUris), now)
        .run();
};

/**
 * A registered client.
 * @param db - The D1 database
 * @param clientId - The client's id
 * @returns The client, or null when no client has that id
 */
export const findClient = async (db: D1Database, clientId: string): Promise<OAuthClient | null> => {
    const row = await db
        .prepare('SELECT redirect_uris FROM oauth_clients WHERE client_id = ?')
        .bind(clientId)
        .first<{ redirect_uris: string }>();
    if (!row) return null;
    const redirectUris: unknown = JSON.parse(row.redirect_uris);
    return { clientId, redirectUris: Array.isArray(redirectUris) ? redirectUris.filter(uri => typeof uri === 'string') : [] };
};

/** What a sign-in carries through GitHub, and then through the code. */
export interface Grant {
    clientId: string;
    redirectUri: string;
    codeChallenge: string;
    /** The client's own `state`, handed back with the code. */
    clientState: string | null;
}

/**
 * Remembers a sign-in while the user is at GitHub.
 * @param db - The D1 database
 * @param grant - What the client asked for
 * @param now - The current time in milliseconds
 * @returns The state to send GitHub
 */
export const savePending = async (db: D1Database, grant: Grant, now: number): Promise<string> => {
    const state = newSecret();
    // Expired sign-ins of anyone are dropped on the way; there are only ever a few.
    await db.prepare('DELETE FROM oauth_pending WHERE expires_at < ?').bind(now).run();
    await db
        .prepare(`INSERT INTO oauth_pending (state_hash, client_id, redirect_uri, code_challenge, client_state, expires_at)
            VALUES (?, ?, ?, ?, ?, ?)`)
        .bind(await hashSecret(state), grant.clientId, grant.redirectUri, grant.codeChallenge, grant.clientState, now + LIFETIME.pending)
        .run();
    return state;
};

/**
 * Takes a waiting sign-in back: each state works once.
 * @param db - The D1 database
 * @param state - The state GitHub handed back
 * @param now - The current time in milliseconds
 * @returns The sign-in, or null when the state is unknown, used or expired
 */
export const takePending = async (db: D1Database, state: string, now: number): Promise<Grant | null> => {
    const row = await db
        .prepare(`DELETE FROM oauth_pending WHERE state_hash = ? RETURNING
            client_id AS clientId, redirect_uri AS redirectUri, code_challenge AS codeChallenge,
            client_state AS clientState, expires_at AS expiresAt`)
        .bind(await hashSecret(state))
        .first<Grant & { expiresAt: number }>();
    if (!row || row.expiresAt < now) return null;
    return { clientId: row.clientId, redirectUri: row.redirectUri, codeChallenge: row.codeChallenge, clientState: row.clientState };
};

/**
 * Issues the one-time code for a signed-in user.
 * @param db - The D1 database
 * @param grant - The sign-in it finishes
 * @param user - The signed-in user's e-mail
 * @param now - The current time in milliseconds
 * @returns The code
 */
export const saveCode = async (db: D1Database, grant: Grant, user: string, now: number): Promise<string> => {
    const code = newSecret();
    await db.prepare('DELETE FROM oauth_codes WHERE expires_at < ?').bind(now).run();
    await db
        .prepare(`INSERT INTO oauth_codes (code_hash, client_id, redirect_uri, code_challenge, user, expires_at)
            VALUES (?, ?, ?, ?, ?, ?)`)
        .bind(await hashSecret(code), grant.clientId, grant.redirectUri, grant.codeChallenge, user, now + LIFETIME.code)
        .run();
    return code;
};

/**
 * Takes a code back: each code works once.
 * @param db - The D1 database
 * @param code - The code the client sends
 * @param now - The current time in milliseconds
 * @returns The sign-in and its user, or null when the code is unknown, used or expired
 */
export const takeCode = async (db: D1Database, code: string, now: number): Promise<(Grant & { user: string }) | null> => {
    const row = await db
        .prepare(`DELETE FROM oauth_codes WHERE code_hash = ? RETURNING
            client_id AS clientId, redirect_uri AS redirectUri, code_challenge AS codeChallenge, user, expires_at AS expiresAt`)
        .bind(await hashSecret(code))
        .first<{ clientId: string; redirectUri: string; codeChallenge: string; user: string; expiresAt: number }>();
    if (!row || row.expiresAt < now) return null;
    return { clientId: row.clientId, redirectUri: row.redirectUri, codeChallenge: row.codeChallenge, clientState: null, user: row.user };
};

/**
 * Issues a token.
 * @param db - The D1 database
 * @param kind - Access or refresh token
 * @param clientId - The client it is for
 * @param user - Whose data it opens
 * @param now - The current time in milliseconds
 * @returns The token
 */
export const saveToken = async (db: D1Database, kind: TokenKind, clientId: string, user: string, now: number): Promise<string> => {
    const token = newSecret();
    const lifetime = kind === 'access' ? LIFETIME.accessToken : LIFETIME.refreshToken;
    await db
        .prepare('INSERT INTO oauth_tokens (token_hash, kind, client_id, user, expires_at) VALUES (?, ?, ?, ?, ?)')
        .bind(await hashSecret(token), kind, clientId, user, now + lifetime)
        .run();
    return token;
};

/**
 * Whose data a token opens.
 * @param db - The D1 database
 * @param kind - The kind it must be
 * @param token - The token as sent
 * @param now - The current time in milliseconds
 * @returns The client and user, or null for an unknown or expired token
 */
export const findToken = async (
    db: D1Database,
    kind: TokenKind,
    token: string,
    now: number,
): Promise<{ clientId: string; user: string } | null> => {
    const row = await db
        .prepare('SELECT client_id AS clientId, user, expires_at AS expiresAt FROM oauth_tokens WHERE token_hash = ? AND kind = ?')
        .bind(await hashSecret(token), kind)
        .first<{ clientId: string; user: string; expiresAt: number }>();
    return row && row.expiresAt >= now ? { clientId: row.clientId, user: row.user } : null;
};

/**
 * Removes a token, such as a refresh token that has just been used, and every expired one.
 * @param db - The D1 database
 * @param token - The token as sent
 * @param now - The current time in milliseconds
 */
export const removeToken = async (db: D1Database, token: string, now: number): Promise<void> => {
    await db.prepare('DELETE FROM oauth_tokens WHERE token_hash = ? OR expires_at < ?').bind(await hashSecret(token), now).run();
};

/**
 * Whether an e-mail belongs to someone who has synced through the Access login (ADR 0017).
 * @param db - The D1 database
 * @param email - The lower-cased e-mail
 * @returns True when the account has synced data
 */
export const hasSyncedData = async (db: D1Database, email: string): Promise<boolean> =>
    (await db.prepare('SELECT 1 AS found FROM sync_counters WHERE user = ?').bind(email).first()) !== null;
