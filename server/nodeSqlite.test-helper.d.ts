/**
 * The few parts of Node's built-in `node:sqlite` the server tests use. The
 * server's own types are the Workers types, without Node's, so they are
 * declared here instead of pulling in all of `@types/node`.
 */
declare module 'node:sqlite' {
    export interface StatementSync {
        all(...params: unknown[]): Record<string, unknown>[];
        get(...params: unknown[]): Record<string, unknown> | undefined;
        run(...params: unknown[]): { changes: number | bigint; lastInsertRowid: number | bigint };
    }
    /** An open database. */
    export class DatabaseSync {
        /**
         * Opens a database.
         * @param path - A file, or ':memory:' for one that lives only in memory
         */
        constructor(path: string);
        /**
         * Runs statements that return nothing.
         * @param sql - One or more statements
         */
        exec(sql: string): void;
        /**
         * Prepares one statement.
         * @param sql - The statement
         * @returns The statement, to run with parameters
         */
        prepare(sql: string): StatementSync;
        /** Closes the database. */
        close(): void;
    }
}
