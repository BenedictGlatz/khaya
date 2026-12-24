// The kept targets on the native backend (ADR 0058), against a real in-memory SQLite.
import { sqliteExpo } from './sqliteExpo.test-helper';
import type { ExpoLikeDatabase } from './sqliteExpo.test-helper';
import { loadDayTargetsFromDB, saveDayTargetsToDB } from './dayTargets';
import { clearAllDataFromDB, exportAllDataFromDB, importAllDataToDB } from './maintenance';

let mockDatabase: ExpoLikeDatabase;
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn(async () => mockDatabase) }));
beforeAll(() => { mockDatabase = sqliteExpo(); });

const targets = (calories: number) => ({ calories, protein: 150, carbs: 130, fat: 80, phase: 'cut' as const });

it('keeps days, replaces one, and carries them through a backup', async () => {
    await saveDayTargetsToDB({ '2026-12-23': targets(2000), '2026-12-24': targets(2100) });
    expect(await saveDayTargetsToDB({ '2026-12-24': targets(2200) })).toBe(true);
    const kept = { '2026-12-23': targets(2000), '2026-12-24': targets(2200) };
    expect(await loadDayTargetsFromDB()).toEqual(kept);
    const backup = await exportAllDataFromDB();
    await clearAllDataFromDB();
    expect(await loadDayTargetsFromDB()).toEqual({});
    if (!backup) throw new Error('no backup');
    await importAllDataToDB(backup);
    expect(await loadDayTargetsFromDB()).toEqual(kept);
});
