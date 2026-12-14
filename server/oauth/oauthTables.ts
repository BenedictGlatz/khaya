/**
 * The tables of Claude's sign-in (ADR 0017), apart from the code that uses
 * them so that `schema.ts` can list them without importing that code.
 */

/** The tables, created with the others in `ensureSchema`. */
export const OAUTH_TABLES = [
    `CREATE TABLE IF NOT EXISTS oauth_clients (
        client_id TEXT PRIMARY KEY,
        client_name TEXT,
        redirect_uris TEXT NOT NULL,
        created_at INTEGER NOT NULL
    )`,
    // A sign-in while the user is at GitHub, found again by the state GitHub hands back.
    `CREATE TABLE IF NOT EXISTS oauth_pending (
        state_hash TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        redirect_uri TEXT NOT NULL,
        code_challenge TEXT NOT NULL,
        client_state TEXT,
        expires_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS oauth_codes (
        code_hash TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        redirect_uri TEXT NOT NULL,
        code_challenge TEXT NOT NULL,
        user TEXT NOT NULL,
        expires_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS oauth_tokens (
        token_hash TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        client_id TEXT NOT NULL,
        user TEXT NOT NULL,
        expires_at INTEGER NOT NULL
    )`,
];
