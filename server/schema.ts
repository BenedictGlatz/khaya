/**
 * The tables of the weight import. They stand apart from the sync schema of
 * M4 (#96): imported weigh-ins wait here until each device has pulled them
 * into its own weight history.
 */

const STATEMENTS = [
    // One key per user for the Shortcut; only its SHA-256 hash is stored.
    `CREATE TABLE IF NOT EXISTS import_keys (
        key_hash TEXT PRIMARY KEY,
        user TEXT NOT NULL,
        created_at TEXT NOT NULL
    )`,
    'CREATE INDEX IF NOT EXISTS import_keys_user ON import_keys (user)',
    // Each measurement once: the Shortcut sends the newest one every time the scale app is left.
    `CREATE TABLE IF NOT EXISTS health_weights (
        user TEXT NOT NULL,
        measured_at TEXT NOT NULL,
        kg REAL NOT NULL,
        received_at TEXT NOT NULL,
        PRIMARY KEY (user, measured_at)
    )`,
];

let ready: D1Database | null = null;

/**
 * Creates the tables on the first call of a function instance; later calls do nothing.
 * @param db - The D1 database
 */
export const ensureSchema = async (db: D1Database): Promise<void> => {
    if (ready === db) return;
    await db.batch(STATEMENTS.map(statement => db.prepare(statement)));
    ready = db;
};
