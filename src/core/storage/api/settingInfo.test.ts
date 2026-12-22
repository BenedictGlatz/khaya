import { loadAppSettingFromDB, saveAppSettingToDB } from '../database';
import { loadSettingInfo, saveSettingInfo } from './settingInfo';

jest.mock('../database', () => ({
    loadAppSettingFromDB: jest.fn(() => Promise.resolve(null)),
    saveAppSettingToDB: jest.fn(() => Promise.resolve(true)),
}));
jest.mock('./ensureDb', () => ({ ensureDbInitialized: jest.fn(() => Promise.resolve()) }));

describe('what the settings explain (#400)', () => {
    it('is hints without studies until changed', async () => {
        expect(await loadSettingInfo()).toEqual({ hints: true, studies: false });
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce({ hints: 'no', studies: true });
        expect(await loadSettingInfo()).toEqual({ hints: true, studies: true });
        jest.mocked(loadAppSettingFromDB).mockRejectedValueOnce(new Error('closed'));
        expect(await loadSettingInfo()).toEqual({ hints: true, studies: false });
    });

    it('is saved as one setting', async () => {
        await saveSettingInfo({ hints: false, studies: true });
        expect(saveAppSettingToDB).toHaveBeenCalledWith('setting_info', { hints: false, studies: true });
    });
});
