import { act, renderHook } from '@testing-library/react-native';
import { getLatestWeight, loadStressLevels, loadUserProfile, loadWeightHistory, saveUserProfile } from '@core/storage';
import type { UserProfile, WeightHistory } from '@core/storage/types';
import { normalizeProfileSettings } from '@core/calculations';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { useSmartTracker } from './useSmartTracker';

const TODAY = '2026-12-20';

// A weigh-in every other day for three weeks, losing 0.2 kg a week from 80 kg.
const slowCut = (): WeightHistory => {
    const history: WeightHistory = {};
    for (let back = 20; back >= 0; back -= 2) {
        const date = toLocalISODate(addDays(fromLocalISODate(TODAY), -back));
        history[date] = { weight: 80 - (0.2 * (20 - back)) / 7, timestamp: `${date}T07:00:00.000Z` };
    }
    return history;
};

const profileWith = (smartTracker: unknown): UserProfile => ({
    name: 'Sam', birthday: '1990-01-01', gender: 'M', height: 180, weight: 80, kcalAdjustment: 0, gymCost: 0,
    settings: { ...normalizeProfileSettings({ goalPhase: 'cut' }), smartTracker },
    activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 },
});

// The tracker settings the last save stored.
const savedTracker = (): Record<string, unknown> =>
    (jest.mocked(saveUserProfile).mock.calls.at(-1)?.[0]?.settings?.smartTracker ?? {}) as Record<string, unknown>;

describe('useSmartTracker', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(loadWeightHistory).mockResolvedValue(slowCut());
        jest.mocked(getLatestWeight).mockResolvedValue({ weight: 79.4, timestamp: `${TODAY}T07:00:00.000Z` } as never);
        jest.mocked(loadStressLevels).mockResolvedValue({});
    });

    it('asks first, then stores the change and reloads the target (#316)', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue(profileWith({ mode: 'confirm' }));
        const onTargetChanged = jest.fn().mockResolvedValue(undefined);
        const { result } = renderHook(() => useSmartTracker(TODAY, onTargetChanged));
        await act(() => result.current.reload());
        expect(result.current.suggestion).toMatchObject({ kind: 'change', kcalChange: -150 });
        expect(saveUserProfile).not.toHaveBeenCalled();
        expect(loadStressLevels).toHaveBeenCalledWith(expect.arrayContaining([TODAY, '2026-11-29']));

        await act(() => result.current.accept());
        expect(savedTracker()).toMatchObject({ adjustment: { phase: 'cut', kcal: -150, changedOn: TODAY }, unseenChange: null });
        expect(onTargetChanged).toHaveBeenCalled();
        expect(result.current.suggestion).toEqual({ kind: 'none' });
    });

    it("aims at the phase's own goal, from weigh-ins since it was set (#611)", async () => {
        const withGoal = (setOn: string): UserProfile => {
            const profile = profileWith({ mode: 'confirm' });
            // As fast as it really loses, 0.2 kg a week, which is too slow only for the general pace.
            const days = 77 - (fromLocalISODate(setOn).getTime() - fromLocalISODate('2026-11-29').getTime()) / 86_400_000;
            const goal = { phase: 'cut', goal: { kind: 'weight', weight: 80 - (0.2 * days) / 7 }, from: { date: setOn, weight: 80 } };
            return { ...profile, settings: { ...profile.settings, phaseEndDate: '2027-02-14T12:00:00.000Z', phaseGoal: goal } };
        };
        const suggestion = async (profile: UserProfile) => {
            jest.mocked(loadUserProfile).mockResolvedValue(profile);
            const { result } = renderHook(() => useSmartTracker(TODAY, jest.fn()));
            await act(() => result.current.reload());
            return result.current.suggestion;
        };
        expect(await suggestion(withGoal('2026-11-30'))).toEqual({ kind: 'none' });
        const faster = withGoal('2026-11-30');
        const goal = { ...(faster.settings.phaseGoal as object), goal: { kind: 'weight', weight: 72 } };
        expect(await suggestion({ ...faster, settings: { ...faster.settings, phaseGoal: goal } })).toMatchObject({ kind: 'change', kcalChange: -150 });
        // Set last week, there is too little to go by yet.
        const recent = { ...goal, from: { date: '2026-12-13', weight: 80 } };
        expect(await suggestion({ ...faster, settings: { ...faster.settings, phaseGoal: recent } })).toEqual({ kind: 'none' });
    });

    it('stores the day a suggestion was turned down', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue(profileWith({ mode: 'confirm' }));
        const { result } = renderHook(() => useSmartTracker(TODAY, jest.fn()));
        await act(() => result.current.reload());
        await act(() => result.current.dismiss());
        expect(savedTracker()).toMatchObject({ dismissedOn: TODAY, adjustment: null });
    });

    it('changes the target by itself in automatic mode and leaves a note until read', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue(profileWith({ mode: 'auto' }));
        const onTargetChanged = jest.fn().mockResolvedValue(undefined);
        const { result } = renderHook(() => useSmartTracker(TODAY, onTargetChanged));
        await act(() => result.current.reload());
        expect(savedTracker()).toMatchObject({ adjustment: { kcal: -150 }, unseenChange: { kcalChange: -150 } });
        expect(onTargetChanged).toHaveBeenCalled();
        expect(result.current.unseenChange).toMatchObject({ kcalChange: -150 });
        expect(result.current.suggestion).toEqual({ kind: 'none' });

        jest.mocked(loadUserProfile).mockResolvedValue(profileWith(savedTracker()));
        await act(() => result.current.markSeen());
        expect(result.current.unseenChange).toBeNull();
        expect(savedTracker()).toMatchObject({ unseenChange: null, adjustment: { kcal: -150 } });
    });

    it('says nothing while off', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue(profileWith(undefined));
        const { result } = renderHook(() => useSmartTracker(TODAY, jest.fn()));
        await act(() => result.current.reload());
        expect(result.current.suggestion).toEqual({ kind: 'none' });
        expect(loadWeightHistory).not.toHaveBeenCalled();
    });
});
