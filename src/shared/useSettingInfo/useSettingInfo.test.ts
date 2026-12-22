import { act, renderHook } from '@testing-library/react-native';
import { loadSettingInfo, saveSettingInfo } from '@core/storage';
import { changeSettingInfo, reloadSettingInfo, useSettingInfo } from './useSettingInfo';

describe('useSettingInfo', () => {
    it('follows a change at once and saves it, and reads what a sync brought', async () => {
        const { result } = renderHook(() => useSettingInfo());
        expect(result.current).toEqual({ hints: true, studies: false });
        await act(() => changeSettingInfo({ studies: true }));
        expect(result.current).toEqual({ hints: true, studies: true });
        expect(saveSettingInfo).toHaveBeenCalledWith({ hints: true, studies: true });

        jest.mocked(loadSettingInfo).mockResolvedValueOnce({ hints: false, studies: false });
        await act(() => reloadSettingInfo());
        expect(result.current).toEqual({ hints: false, studies: false });
    });
});
