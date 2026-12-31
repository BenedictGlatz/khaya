// A sync server and devices in memory, for the tests of the sync.
import { runSync } from './syncEngine';
import type { SyncDeps } from './syncEngine';
import type { SyncState } from './syncState';
import type { RemoteRecord, SyncProblem } from './syncTypes';

/** The ingredients' entry. */
export const INGREDIENTS = '@fit_fuel_ingredients';

// The server's rules from server/sync.ts, in memory: newer wins, tombstones, a seq per change.
interface StoredRecord extends RemoteRecord {
    owner: string;
    seq: number;
}

/** The sync server. */
export class FakeServer {
    records = new Map<string, StoredRecord>();
    seq = 0;
    user = 'me@example.org';
    problem: SyncProblem | null = null;
    pushes = 0;

    pull = async (since: number) => {
        if (this.problem) return { ok: false as const, problem: this.problem };
        const changed = [...this.records.values()]
            .filter(record => record.owner === this.user && record.seq > since)
            .sort((a, b) => a.seq - b.seq);
        const records = changed.map(({ key, part, value, updatedAt }) => ({ key, part, value, updatedAt }));
        const last = changed[changed.length - 1];
        return { ok: true as const, value: { user: this.user, records, cursor: last ? last.seq : since, more: false } };
    };

    push = async (records: RemoteRecord[]) => {
        if (this.problem) return { ok: false as const, problem: this.problem };
        this.pushes += 1;
        const rejected: RemoteRecord[] = [];
        for (const record of records) {
            const id = `${this.user}|${record.key}|${record.part}`;
            const stored = this.records.get(id);
            if (stored && stored.updatedAt > record.updatedAt) {
                rejected.push({ key: stored.key, part: stored.part, value: stored.value, updatedAt: stored.updatedAt });
            } else {
                this.seq += 1;
                this.records.set(id, { ...record, owner: this.user, seq: this.seq });
            }
        }
        return { ok: true as const, value: { user: this.user, rejected } };
    };
}

// One device: its stored entries and its sync bookkeeping, all in memory.
/** A device that syncs with it. */
export class FakeDevice {
    entries: Record<string, string> = {};
    state: SyncState = { user: null, cursor: 0, pending: {}, lastSyncAt: null };
    shadow = new Map<string, string>();
    clock = 1000;

    /**
     *
     * @param server
     */
    /**
     * A new device.
     * @param server - The server it syncs with
     */
    constructor(private server: FakeServer) {}

    /**
     * What a sync run of this device works with.
     * @param overrides - Parts to replace
     * @returns The storage and server access
     */
    deps(overrides: Partial<SyncDeps> = {}): SyncDeps {
        return {
            readEntries: async () => ({ ...this.entries }),
            writeEntries: async changes => {
                for (const [key, value] of Object.entries(changes)) {
                    if (value === null) delete this.entries[key];
                    else this.entries[key] = value;
                }
                return true;
            },
            loadState: async () => JSON.parse(JSON.stringify(this.state)),
            saveState: async state => { this.state = JSON.parse(JSON.stringify(state)); },
            loadShadow: async () => new Map(this.shadow),
            saveShadow: async shadow => { this.shadow = new Map(shadow); },
            pull: since => this.server.pull(since),
            push: records => this.server.push(records),
            now: () => this.clock,
            ...overrides,
        };
    }

    /**
     * Runs one sync, a second later.
     * @param options - As for `runSync`
     * @param options.replaceDeviceData - The user agreed that the account's data replaces the device's
     * @returns What happened
     */
    sync(options?: { replaceDeviceData?: boolean }) {
        this.clock += 1000;
        return runSync(this.deps(), options);
    }

    /**
     * The ingredients on the device.
     * @returns The list
     */
    ingredients(): Array<{ id: number; name: string }> {
        return JSON.parse(this.entries[INGREDIENTS] ?? '[]');
    }

    /**
     * Changes the ingredients on the device, a second later.
     * @param list - The new list
     */
    setIngredients(list: Array<{ id: number; name: string }>): void {
        this.clock += 1000;
        this.entries[INGREDIENTS] = JSON.stringify(list);
    }
}
