// The tables of the tree (ADR 0080), created with all others in connection.ts: one JSON text by id each.
const tableOf = (name: string): string => `CREATE TABLE IF NOT EXISTS ${name} (id TEXT PRIMARY KEY, data TEXT NOT NULL);`;

/** SQL that creates the tree's tables where they are missing. */
export const TREE_TABLES = ['tree_plantings', 'tree_waterings', 'tree_points'].map(tableOf).join('\n');
