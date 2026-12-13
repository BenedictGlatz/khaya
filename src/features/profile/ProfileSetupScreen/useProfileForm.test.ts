import { renderHook, act, waitFor } from '@testing-library/react-native';
import { loadUserProfile, saveUserProfile, saveWeightEntry } from '@core/storage';
import type { UserProfile } from '@core/storage/types';
import { normalizeProfileSettings } from '@core/calculations';
import { useProfileForm } from './useProfileForm';

const storedProfile: UserProfile = {
    name: 'Sam', birthday: '', gender: 'M', height: 180, weight: 80, kcalAdjustment: 0, gymCost: 0,
    settings: normalizeProfileSettings(null),
    activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 },
};

describe('useProfileForm', () => {
    afterEach(() => {
        jest.mocked(loadUserProfile).mockResolvedValue(null);
        jest.mocked(saveUserProfile).mockResolvedValue(true);
        jest.mocked(saveWeightEntry).mockClear();
    });

    it('starts as a first setup when nothing is stored', async () => {
        const { result } = renderHook(() => useProfileForm());
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        expect(result.current.isFirstSetup).toBe(true);
        expect(result.current.values.name).toBe('');
    });

    it('fills the form from a stored profile', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue(storedProfile);
        const { result } = renderHook(() => useProfileForm());
        await waitFor(() => expect(result.current.isFirstSetup).toBe(false));
        expect(result.current.values.height).toBe('180');
    });

    it('reports the first problem instead of saving', async () => {
        const { result } = renderHook(() => useProfileForm());
        let outcome = '';
        await act(async () => {
            outcome = await result.current.save();
        });
        expect(outcome).toBe('missingName');
        expect(saveUserProfile).not.toHaveBeenCalled();
    });

    it('saves the profile and the starting weight on a first setup', async () => {
        jest.mocked(saveUserProfile).mockClear();
        const { result } = renderHook(() => useProfileForm());
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        act(() => {
            result.current.setField('name', 'Alex');
            result.current.setField('height', '170');
            result.current.setField('initialWeight', '65');
        });

        let outcome = '';
        await act(async () => {
            outcome = await result.current.save();
        });

        expect(outcome).toBe('saved');
        expect(saveUserProfile).toHaveBeenCalledWith(expect.objectContaining({ name: 'Alex', height: 170 }));
        expect(saveWeightEntry).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), 65);
    });

    it('reports a failed save', async () => {
        jest.mocked(loadUserProfile).mockResolvedValue(storedProfile);
        jest.mocked(saveUserProfile).mockResolvedValue(false);
        const { result } = renderHook(() => useProfileForm());
        await waitFor(() => expect(result.current.isFirstSetup).toBe(false));

        let outcome = '';
        await act(async () => {
            outcome = await result.current.save();
        });
        expect(outcome).toBe('saveFailed');
        expect(saveWeightEntry).not.toHaveBeenCalled();
    });

    it('updates one activity without touching the others', async () => {
        const { result } = renderHook(() => useProfileForm());
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        act(() => result.current.setActivity('sleep', '7.5'));
        expect(result.current.values.activities).toMatchObject({ sleep: '7.5', sit: '9' });
    });
});
