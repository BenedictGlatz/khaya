import { renderHook, waitFor } from '@testing-library/react-native';
import { FALLBACK_TARGETS } from '@core/calculations';
import type { DayTargets } from '@core/calculations';
import { loadDayTargets } from '@core/storage';
import { toLocalISODate } from '@core/utils/dates';
import { usePlannerProfile } from './usePlannerProfile';

it('judges a past day by the targets and the phase it had, and today by the current ones (#473)', async () => {
    const past = '2026-01-05';
    const today = toLocalISODate(new Date());
    const kept: DayTargets = { calories: 1900, protein: 170, carbs: 120, fat: 70, phase: 'cut' };
    jest.mocked(loadDayTargets).mockResolvedValueOnce({ [past]: kept, [today]: kept });
    const { result } = renderHook(() => usePlannerProfile());
    await waitFor(() => expect(result.current.targetsOn(past)).toEqual(kept));
    expect(result.current.targetsOn(today)).toEqual(FALLBACK_TARGETS);
    expect(result.current.targetsOn('2026-01-04')).toEqual(FALLBACK_TARGETS);
});
