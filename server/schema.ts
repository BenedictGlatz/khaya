/**
 * The server's tables: those of the import from Apple Health, where weigh-ins,
 * steps and nights wait until each device has pulled them into its own data, those
 * of the sync (ADR 0016), which keep every user's records, and those of
 * Claude's sign-in (ADR 0017, `oauth/`).
 */
import { OAUTH_TABLES } from './oauth/oauthTables';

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
    // The body fat a smart scale measured with a weigh-in (#319), under the weigh-in's time.
    `CREATE TABLE IF NOT EXISTS health_body_fat (
        user TEXT NOT NULL,
        measured_at TEXT NOT NULL,
        percent REAL NOT NULL,
        PRIMARY KEY (user, measured_at)
    )`,
    // A day's steps from Apple Health (#546): one total per day, the newest sent. The day is the phone's own.
    `CREATE TABLE IF NOT EXISTS health_steps (
        user TEXT NOT NULL,
        day TEXT NOT NULL,
        steps INTEGER NOT NULL,
        received_at TEXT NOT NULL,
        PRIMARY KEY (user, day)
    )`,
    // A night's sleep from Apple Health (#530), by the day of waking up, with the phone's own clock times.
    // "span" is the minutes from asleep to awake, "minutes" those really asleep, where they are known.
    `CREATE TABLE IF NOT EXISTS health_sleep (
        user TEXT NOT NULL,
        day TEXT NOT NULL,
        asleep TEXT NOT NULL,
        awake TEXT NOT NULL,
        minutes INTEGER,
        span INTEGER NOT NULL,
        received_at TEXT NOT NULL,
        PRIMARY KEY (user, day)
    )`,
    // The pulse from Apple Health (#556), one average per hour of the phone's clock ('YYYY-MM-DDTHH'); which hours were
    // slept through is worked out with health_sleep when the app asks.
    `CREATE TABLE IF NOT EXISTS health_pulse (
        user TEXT NOT NULL,
        hour TEXT NOT NULL,
        pulse REAL NOT NULL,
        received_at TEXT NOT NULL,
        PRIMARY KEY (user, hour)
    )`,
    // The watch's estimate of the cardio fitness, the newest of each day.
    `CREATE TABLE IF NOT EXISTS health_cardio (
        user TEXT NOT NULL,
        day TEXT NOT NULL,
        value REAL NOT NULL,
        received_at TEXT NOT NULL,
        PRIMARY KEY (user, day)
    )`,
    // One row per record of a user's data: a removed record keeps its row with
    // value NULL, so other devices remove it too. seq is the cursor devices pull from.
    `CREATE TABLE IF NOT EXISTS sync_records (
        user TEXT NOT NULL,
        data_key TEXT NOT NULL,
        part TEXT NOT NULL,
        value TEXT,
        updated_at INTEGER NOT NULL,
        seq INTEGER NOT NULL,
        PRIMARY KEY (user, data_key, part)
    )`,
    'CREATE INDEX IF NOT EXISTS sync_records_seq ON sync_records (user, seq)',
    // The last seq handed out per user, so every change gets a higher one.
    `CREATE TABLE IF NOT EXISTS sync_counters (
        user TEXT PRIMARY KEY,
        seq INTEGER NOT NULL
    )`,
    ...OAUTH_TABLES,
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
