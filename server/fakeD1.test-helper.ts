/**
 * A stand-in for D1 in the server tests: every statement goes to `answer`,
 * which returns what `first`, `run` or `all` should give for that SQL.
 */
export interface FakeCall {
    sql: string;
    args: unknown[];
}

export type Answer = (sql: string, args: unknown[]) => unknown;

/**
 * Builds a fake database.
 * @param answer - Returns the result of a statement
 * @returns The fake, typed as D1, and the list of statements it ran
 */
export const fakeD1 = (answer: Answer = () => null): { db: D1Database; calls: FakeCall[] } => {
    const calls: FakeCall[] = [];
    const statement = (sql: string, args: unknown[] = []) => ({
        sql,
        args,
        bind: (...bound: unknown[]) => statement(sql, bound),
        first: async () => { calls.push({ sql, args }); return answer(sql, args); },
        run: async () => { calls.push({ sql, args }); return answer(sql, args) ?? { meta: { changes: 0 } }; },
        all: async () => { calls.push({ sql, args }); return answer(sql, args) ?? { results: [] }; },
    });
    const db = {
        prepare: (sql: string) => statement(sql),
        batch: async (statements: { sql: string; args: unknown[] }[]) => {
            for (const { sql, args } of statements) calls.push({ sql, args });
            return [];
        },
    };
    return { db: db as unknown as D1Database, calls };
};
