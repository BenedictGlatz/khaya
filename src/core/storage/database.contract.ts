/**
 * Compile-time proof that both platform backends implement the storage contract.
 *
 * Nothing imports this file, so it never runs and never ships; `npm run
 * typecheck` checks it like any other file. If a function is added, renamed or
 * changes its signature on one platform only, the matching line below fails.
 * This is the automated form of the "platform parity" rule in CLAUDE.md.
 */
import type * as Native from './database.native';
import type * as Web from './database.web';
import type { StorageBackend } from './types';

type Implements<T extends StorageBackend> = T;

export type NativeImplementsStorageBackend = Implements<typeof Native>;
export type WebImplementsStorageBackend = Implements<typeof Web>;
