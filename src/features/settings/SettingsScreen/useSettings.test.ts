import { renderHook, act, waitFor } from '@testing-library/react-native';
import { loadUserProfile, saveUserProfile, getLatestWeight } from '@core/storage';
import type { UserProfile } from '@core/storage/types';
import { normalizeProfileSettings } from '@core/calculations';
import { setSoundsOn } from '@core/sound';
import { useSettings } from './useSettings';

jest.mock('@core/sound', () => ({ ...jest.requireActual<object>('@core/sound'), setSoundsOn: jest.fn() }));

const storedProfile: UserProfile = {
    name: 'Sam', birthday: '1990-01-01', gender: 'M', height: 180, weight: 80, kcalAdjustment: 0, gymCost: 0,
    settings: { ...normalizeProfileSettings(null), weekStartDay: 0, notifications: false },
    activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 },
};

// The settings object of the last profile handed to saveUserProfile.
const lastSavedSettings = () => {
    const calls = jest.mocked(saveUserProfile).mock.calls;
    const settings = calls[calls.length - 1]?.[0].settings;
    return settings ? normalizeProfileSettings(settings) : undefined;
};

describe('useSettings', () => {
    beforeEach(() => {
        jest.mocked(loadUserProfile).mockResolvedValue(storedProfile);
        jest.mocked(saveUserProfile).mockClear();
    });

    afterEach(() => {
        jest.mocked(loadUserProfile).mockResolvedValue(null);
        jest.mocked(getLatestWeight).mockResolvedValue(null);
    });

    it('loads the stored settings, but has no TDEE without a weigh-in', async () => {
        const { result } = renderHook(() => useSettings());
        await waitFor(() => expect(result.current.weekStartDay).toBe(0));
        expect(result.current.notifications).toBe(false);
        expect(result.current.percentTexts).toEqual({ bulk: '10', cut: '-15' });
        expect(result.current.tdee).toBeNull();
    });

    it('works out the TDEE once a weigh-in exists', async () => {
        jest.mocked(getLatestWeight).mockResolvedValue({ date: '2026-01-01', weight: 80, timestamp: '2026-01-01T08:00:00.000Z' });
        const { result } = renderHook(() => useSettings());
        await waitFor(() => expect(result.current.tdee).toBeGreaterThan(0));
    });

    it('turns the app sounds off and leaves the chameleon its own (#450)', async () => {
        const { result } = renderHook(() => useSettings());
        await waitFor(() => expect(result.current.weekStartDay).toBe(0));
        act(() => result.current.setAppSounds(false));
        expect(result.current).toMatchObject({ appSounds: false, chameleonSounds: true });
        expect(setSoundsOn).toHaveBeenCalledTimes(1);
        expect(setSoundsOn).toHaveBeenCalledWith('app', false);
        await waitFor(() => expect(lastSavedSettings()?.appSounds).toBe(false));
    });

    it('stores a new week start day', async () => {
        const { result } = renderHook(() => useSettings());
        await waitFor(() => expect(result.current.weekStartDay).toBe(0));
        act(() => result.current.setWeekStartDay(3));
        expect(result.current.weekStartDay).toBe(3);
        await waitFor(() => expect(lastSavedSettings()?.weekStartDay).toBe(3));
    });

    it('filters typed text and replaces it with the clamped value on commit', async () => {
        const { result } = renderHook(() => useSettings());
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        act(() => result.current.setPercentText('bulk', '9x9'));
        expect(result.current.percentTexts.bulk).toBe('99');

        await act(async () => {
            await result.current.commitPercent('bulk', '99');
        });
        expect(lastSavedSettings()?.phasePercents.bulk).toBe(50);
        expect(result.current.percentTexts.bulk).toBe('50');
        expect(result.current.phasePercents.bulk).toBe(50);
    });

    it('falls back to the default range limiter when the field is emptied', async () => {
        const { result } = renderHook(() => useSettings());
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        act(() => result.current.setRangeText('cut', ''));
        await act(async () => {
            await result.current.commitRange('cut', '');
        });
        expect(lastSavedSettings()?.rangeLimiters.cut).toBe(100);
        expect(result.current.rangeTexts.cut).toBe('100');
    });
});
