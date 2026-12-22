import { act, renderHook } from '@testing-library/react-native';
import { loadSaunaDay, loadSaunaSession, loadSaunaWeekdays, saveSaunaDay, saveSaunaSession } from '@core/storage';
import { useSauna } from './useSauna';

// A Sunday.
const DATE = '2026-12-20';

describe('useSauna', () => {
    beforeEach(() => jest.clearAllMocks());

    it('is off until ticked, then asks for more to drink', async () => {
        const { result } = renderHook(() => useSauna(DATE));
        await act(() => result.current.reload());
        expect(result.current).toMatchObject({ isOn: false, extraGlasses: 0 });
        act(() => result.current.toggle());
        expect(result.current).toMatchObject({ isOn: true, extraGlasses: 2 });
        expect(saveSaunaDay).toHaveBeenLastCalledWith(DATE, true);
        // Unticked again, the day follows the settings as before (#426).
        act(() => result.current.toggle());
        expect(saveSaunaDay).toHaveBeenLastCalledWith(DATE, null);
    });

    it('is on by itself on a weekly day, unless the day says otherwise (#399)', async () => {
        jest.mocked(loadSaunaWeekdays).mockResolvedValue([0]);
        const { result } = renderHook(() => useSauna(DATE));
        await act(() => result.current.reload());
        expect(result.current.isOn).toBe(true);
        act(() => result.current.toggle());
        expect(saveSaunaDay).toHaveBeenLastCalledWith(DATE, false);
        jest.mocked(loadSaunaDay).mockResolvedValueOnce(false);
        await act(() => result.current.reload());
        expect(result.current.isOn).toBe(false);
        jest.mocked(loadSaunaWeekdays).mockResolvedValue([]);
    });

    it('keeps another session for the day, and forgets it at the usual one', async () => {
        jest.mocked(loadSaunaDay).mockResolvedValueOnce(true);
        jest.mocked(loadSaunaSession).mockResolvedValueOnce({ minutes: 40, temperature: 90 });
        const { result } = renderHook(() => useSauna(DATE));
        await act(() => result.current.reload());
        expect(result.current.extraGlasses).toBe(4);
        act(() => result.current.change({ minutes: 10, temperature: 90 }));
        expect(saveSaunaSession).toHaveBeenLastCalledWith(DATE, { minutes: 10, temperature: 90 });
        expect(result.current.extraGlasses).toBe(1);
        act(() => result.current.change({ minutes: 20, temperature: 90 }));
        expect(saveSaunaSession).toHaveBeenLastCalledWith(DATE, null);
    });
});
