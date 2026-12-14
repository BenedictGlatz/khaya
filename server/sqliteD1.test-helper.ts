/**
 * A real SQLite database behind D1's interface, for server tests that need
 * the SQL itself to run (upserts, json_each): Node's built-in `node:sqlite`,
 * in memory. Only what the server code calls is provided.
 */
import { DatabaseSync } from 'node:sqlite';

// D1 binds `undefined` as NULL; SQLite wants null.
const bindable = (values: unknown[]): unknown[] => values.map(value => (value === undefined ? null : value));

/**
 * Builds an empty in-memory database.
 * @returns The database, typed as D1
 */
export const sqliteD1 = (): D1Database => {
    const sqlite = new DatabaseSync(':memory:');
    const statement = (sql: string, args: unknown[] = []) => ({
        sql,
        args,
        bind: (...bound: unknown[]) => statement(sql, bound),
        first: async () => sqlite.prepare(sql).get(...bindable(args)) ?? null,
        all: async () => ({ results: sqlite.prepare(sql).all(...bindable(args)), success: true }),
        run: async () => {
            const result = sqlite.prepare(sql).run(...bindable(args));
            return { success: true, meta: { changes: Number(result.changes) } };
        },
    });
    const db = {
        prepare: (sql: string) => statement(sql),
        batch: async (statements: { sql: string; args: unknown[] }[]) => {
            const results = [];
            for (const { sql, args } of statements) {
                results.push({ results: sqlite.prepare(sql).all(...bindable(args)), success: true });
            }
            return results;
        },
        exec: async (sql: string) => {
            sqlite.exec(sql);
            return { count: 1, duration: 0 };
        },
    };
    return db as unknown as D1Database;
};
