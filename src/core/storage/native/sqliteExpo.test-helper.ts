/**
 * A real SQLite database behind the part of expo-sqlite's interface the native
 * backend calls, for tests that need the SQL itself to run (migrations, joins):
 * Node's built-in `node:sqlite`, in memory.
 */
import { DatabaseSync } from 'node:sqlite';
import type { SQLInputValue } from 'node:sqlite';

/** The expo-sqlite methods the native backend uses. */
export interface ExpoLikeDatabase {
    execAsync: (sql: string) => Promise<void>;
    runAsync: (sql: string, params?: SQLInputValue[]) => Promise<{ lastInsertRowId: number; changes: number }>;
    getAllAsync: <Row>(sql: string, params?: SQLInputValue[]) => Promise<Row[]>;
    getFirstAsync: <Row>(sql: string, params?: SQLInputValue[]) => Promise<Row | null>;
    withTransactionAsync: (task: () => Promise<void>) => Promise<void>;
    /** The underlying database, to set up or inspect tables directly. */
    sqlite: DatabaseSync;
}

/**
 * Builds an empty in-memory database.
 * @returns The database with expo-sqlite's async methods
 */
export const sqliteExpo = (): ExpoLikeDatabase => {
    // Like SQLite on the device, which leaves foreign keys unenforced.
    const sqlite = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
    return {
        sqlite,
        execAsync: async sql => { sqlite.exec(sql); },
        runAsync: async (sql, params = []) => {
            const result = sqlite.prepare(sql).run(...params);
            return { lastInsertRowId: Number(result.lastInsertRowid), changes: Number(result.changes) };
        },
        getAllAsync: async <Row>(sql: string, params: SQLInputValue[] = []) => sqlite.prepare(sql).all(...params) as Row[],
        getFirstAsync: async <Row>(sql: string, params: SQLInputValue[] = []) => (sqlite.prepare(sql).get(...params) as Row | undefined) ?? null,
        withTransactionAsync: async task => {
            sqlite.exec('BEGIN');
            try {
                await task();
                sqlite.exec('COMMIT');
            } catch (error) {
                sqlite.exec('ROLLBACK');
                throw error;
            }
        },
    };
};
