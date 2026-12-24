import { renderHook, act, waitFor } from '@testing-library/react-native';
import { loadUserProfile, getLatestWeight, loadRhythmDays, saveDayActivity, saveUserProfile } from '@core/storage';
import type { UserProfile } from '@core/storage/types';
import { normalizeProfileSettings } from '@core/calculations';
import { FALLBACK_TARGETS } from '@core/calculations';
import { useGoalProfile } from './useGoalProfile';

const storedProfile: UserProfile = {
    name: 'Sam', birthday: '1990-01-01', gender: 'M', height: 180, weight: 80, kcalAdjustment: 0, gymCost: 0,
    settings: {
        ...normalizeProfileSettings({ goalPhase: 'cut' }),
        phaseStartDate: '2026-11-01T00:00:00.000Z',
        phaseEndDate: '2027-02-01T00:00:00.000Z',
    },
    activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 },
};

describe('useGoalProfile', () => {
    beforeEach(() => {
        jest.mocked(saveUserProfile).mockClear();
    });

    afterEach(() => {
        jest.mocked(loadUserProfile).mockResolvedValue(null);
        jest.mocked(getLatestWeight).mockResolvedValue(null);
    });

    it('starts a twelve-week phase from today and fallback targets before setup', async () => {
        const { result } = renderHook(() => useGoalProfile());
        await act(async () => {
            await result.current.reload();
        });
        const lengthInDays = (result.current.range.end.getTime() - result.current.range.start.getTime()) / 86_400_000;
        expect(Math.round(lengthInDays)).toBe(84);
        expect(result.current.targets).toEqual(FALLBACK_TARGETS);
    });

    it('reads the stored phase and dates', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue(storedProfile);
        const { result } = renderHook(() => useGoalProfile());
        await act(async () => {
            await result.current.reload();
        });
        expect(result.current.phase).toBe('cut');
        expect(result.current.range.start.toISOString()).toBe('2026-11-01T00:00:00.000Z');
        expect(result.current.targets.calories).not.toBe(FALLBACK_TARGETS.calories);
    });

    it('takes the kind of today from the training rhythm (#493)', async () => {
        const hours = { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 };
        const activityWeek = { on: true, training: { ...hours, sit: 7, stressful: 4 }, rest: { ...hours, sit: 11, stressful: 0 }, days: Array(7).fill('normal') };
        jest.mocked(loadUserProfile).mockResolvedValue({ ...storedProfile, settings: { ...storedProfile.settings, activityWeek } });
        jest.mocked(loadRhythmDays).mockResolvedValueOnce({ typeOn: () => 'training', average: { trainingShare: 0.5 } });
        const { result } = renderHook(() => useGoalProfile());
        await act(async () => {
            await result.current.reload();
        });
        expect(result.current.activity).toMatchObject({ type: 'training', changed: false, calorieChange: 0, hours: activityWeek.training });
        act(() => result.current.activity?.setType('rest'));
        expect(result.current.activity).toMatchObject({ type: 'rest', changed: true, hours: activityWeek.rest });
        expect(result.current.activity?.calorieChange).toBeLessThan(0);
    });

    it('prefers the latest weigh-in over the weight given at setup', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue(storedProfile);
        jest.mocked(getLatestWeight).mockResolvedValue({ date: '2026-12-01', weight: 72, timestamp: '2026-12-01T08:00:00.000Z' });
        const { result } = renderHook(() => useGoalProfile());
        await act(async () => {
            await result.current.reload();
        });
        expect(result.current.weight).toBe(72);
    });

    it('takes a refeed day of a cut, and drops it with the phase (#446)', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue({ ...storedProfile, settings: { ...storedProfile.settings, refeedOn: true } });
        const { result } = renderHook(() => useGoalProfile());
        await act(async () => { await result.current.reload(); });
        const before = result.current.targets.calories;
        const today = result.current.refeed?.plan.today ?? '';
        await act(async () => { result.current.refeed?.take(today, false); });
        expect(result.current.refeed?.plan.days).toEqual([today]);
        expect(result.current.targets.calories).toBeGreaterThan(before);
        await act(async () => { await result.current.setPhase('bulk'); });
        expect(result.current.refeed).toBeNull();
        expect(saveUserProfile).toHaveBeenLastCalledWith(expect.objectContaining({ settings: expect.objectContaining({ refeedDays: [] }) }));
    });

    it('stores a phase change in the settings', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue(storedProfile);
        const { result } = renderHook(() => useGoalProfile());
        await act(async () => {
            await result.current.reload();
        });
        await act(async () => {
            await result.current.setPhase('bulk');
        });
        expect(result.current.phase).toBe('bulk');
        await waitFor(() => expect(saveUserProfile).toHaveBeenCalledWith(
            expect.objectContaining({ settings: expect.objectContaining({ goalPhase: 'bulk' }) }),
        ));
    });

    it('drops the smart target\'s change when the phase changes (#316)', async () => {
        const adjustment = { phase: 'cut', kcal: -150, changedOn: '2026-12-13' };
        jest.mocked(loadUserProfile).mockResolvedValue({
            ...storedProfile,
            settings: { ...storedProfile.settings, goalPhase: 'cut', smartTracker: { mode: 'auto', adjustment } },
        });
        const { result } = renderHook(() => useGoalProfile());
        await act(async () => {
            await result.current.reload();
        });
        await act(async () => {
            await result.current.setPhase('bulk');
        });
        expect(saveUserProfile).toHaveBeenCalledWith(expect.objectContaining({
            settings: expect.objectContaining({ goalPhase: 'bulk', smartTracker: expect.objectContaining({ mode: 'auto', adjustment: null }) }),
        }));
    });

    it('changes today\'s activity hours, and forgets them again (#420)', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue(storedProfile);
        const { result } = renderHook(() => useGoalProfile());
        await act(async () => {
            await result.current.reload();
        });
        const usual = result.current.targets.calories;
        expect(result.current.activity).toMatchObject({ hours: storedProfile.activities, type: null, changed: false });

        const lazy = { sleep: 8, sitLie: 2, sit: 9, sitWalk: 3, walkStand: 2, stressful: 0 };
        act(() => result.current.activity?.setHours(lazy));
        expect(result.current.targets.calories).toBeLessThan(usual);
        expect(result.current.activity).toMatchObject({ hours: lazy, changed: true, calorieChange: result.current.targets.calories - usual });
        expect(saveDayActivity).toHaveBeenLastCalledWith(expect.any(String), expect.objectContaining({ hours: lazy }));

        act(() => result.current.activity?.reset());
        expect(result.current.targets.calories).toBe(usual);
        expect(saveDayActivity).toHaveBeenLastCalledWith(expect.any(String), {});
    });

    it('stores nothing before there is a profile', async () => {
        const { result } = renderHook(() => useGoalProfile());
        await act(async () => {
            await result.current.reload();
        });
        act(() => result.current.setPhaseEnd(new Date(2027, 0, 1)));
        expect(result.current.range.end.getFullYear()).toBe(2027);
        expect(saveUserProfile).not.toHaveBeenCalled();
    });
});
