import { renderHook, act, waitFor } from '@testing-library/react-native';
import { loadUserProfile, getLatestWeight, saveUserProfile } from '@core/storage';
import type { UserProfile } from '@core/storage/types';
import { normalizeProfileSettings } from '@core/calculations';
import { FALLBACK_TARGETS } from '@features/dashboard/dashboardTargets';
import { useDashboardProfile } from './useDashboardProfile';

const storedProfile: UserProfile = {
    name: 'Sam', birthday: '1990-01-01', gender: 'M', height: 180, weight: 80, kcalAdjustment: 0, gymCost: 0,
    settings: {
        ...normalizeProfileSettings({ goalPhase: 'cut' }),
        phaseStartDate: '2026-11-01T00:00:00.000Z',
        phaseEndDate: '2027-02-01T00:00:00.000Z',
    },
    activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 },
};

describe('useDashboardProfile', () => {
    beforeEach(() => {
        jest.mocked(saveUserProfile).mockClear();
    });

    afterEach(() => {
        jest.mocked(loadUserProfile).mockResolvedValue(null);
        jest.mocked(getLatestWeight).mockResolvedValue(null);
    });

    it('starts a twelve-week phase from today and fallback targets before setup', async () => {
        const { result } = renderHook(() => useDashboardProfile());
        await act(async () => {
            await result.current.reload();
        });
        const lengthInDays = (result.current.range.end.getTime() - result.current.range.start.getTime()) / 86_400_000;
        expect(Math.round(lengthInDays)).toBe(84);
        expect(result.current.targets).toEqual(FALLBACK_TARGETS);
    });

    it('reads the stored phase and dates', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue(storedProfile);
        const { result } = renderHook(() => useDashboardProfile());
        await act(async () => {
            await result.current.reload();
        });
        expect(result.current.phase).toBe('cut');
        expect(result.current.range.start.toISOString()).toBe('2026-11-01T00:00:00.000Z');
        expect(result.current.targets.calories).not.toBe(FALLBACK_TARGETS.calories);
    });

    it('prefers the latest weigh-in over the weight given at setup', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue(storedProfile);
        jest.mocked(getLatestWeight).mockResolvedValue({ date: '2026-12-01', weight: 72, timestamp: '2026-12-01T08:00:00.000Z' });
        const { result } = renderHook(() => useDashboardProfile());
        await act(async () => {
            await result.current.reload();
        });
        expect(result.current.weight).toBe(72);
    });

    it('stores a phase change in the settings', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue(storedProfile);
        const { result } = renderHook(() => useDashboardProfile());
        await act(async () => {
            await result.current.reload();
        });
        act(() => result.current.setPhase('bulk'));
        expect(result.current.phase).toBe('bulk');
        await waitFor(() => expect(saveUserProfile).toHaveBeenCalledWith(
            expect.objectContaining({ settings: expect.objectContaining({ goalPhase: 'bulk' }) }),
        ));
    });

    it('stores nothing before there is a profile', async () => {
        const { result } = renderHook(() => useDashboardProfile());
        await act(async () => {
            await result.current.reload();
        });
        act(() => result.current.setPhaseEnd(new Date(2027, 0, 1)));
        expect(result.current.range.end.getFullYear()).toBe(2027);
        expect(saveUserProfile).not.toHaveBeenCalled();
    });
});
