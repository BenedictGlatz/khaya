// The kept targets on the web backend (ADR 0058): one sync record per day.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { splitEntry } from '@core/sync/records';
import { loadDayTargetsFromDB, saveDayTargetsToDB } from './dayTargets';
import { STORAGE_KEYS } from './keys';

const targets = (calories: number) => ({ calories, protein: 150, carbs: 130, fat: 80, phase: 'cut' as const });

it('keeps days, replaces one, and syncs each as a record of its own', async () => {
    await saveDayTargetsToDB({ '2026-12-23': targets(2000), '2026-12-24': targets(2100) });
    expect(await saveDayTargetsToDB({ '2026-12-24': targets(2200) })).toBe(true);
    expect(await loadDayTargetsFromDB()).toEqual({ '2026-12-23': targets(2000), '2026-12-24': targets(2200) });
    const text = await AsyncStorage.getItem(STORAGE_KEYS.DAY_TARGETS);
    expect([...splitEntry(STORAGE_KEYS.DAY_TARGETS, text ?? '').keys()]).toEqual(['2026-12-23', '2026-12-24']);
});
