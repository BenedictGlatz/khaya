import { loadAppSettingFromDB, saveAppSettingToDB } from '../database';
import { loadBedtime, loadCardSetupSeen, saveBedtime, saveCardSetupSeen } from './setup';

jest.mock('../database', () => ({ loadAppSettingFromDB: jest.fn(), saveAppSettingToDB: jest.fn(() => Promise.resolve(true)) }));
jest.mock('./ensureDb', () => ({ ensureDbInitialized: jest.fn(() => Promise.resolve()) }));

describe('the setup of the cards (#566)', () => {
    it('keeps one bedtime, and reads only a clock time', async () => {
        await saveBedtime('23:00');
        expect(saveAppSettingToDB).toHaveBeenLastCalledWith('bedtime', '23:00');
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce('23:00').mockResolvedValueOnce('late').mockResolvedValueOnce(null);
        expect([await loadBedtime(), await loadBedtime(), await loadBedtime()]).toEqual(['23:00', null, null]);
    });

    it('asks only once, and again when that cannot be read', async () => {
        await saveCardSetupSeen();
        expect(saveAppSettingToDB).toHaveBeenLastCalledWith('card_setup_seen', true);
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce(true).mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('closed'));
        expect([await loadCardSetupSeen(), await loadCardSetupSeen(), await loadCardSetupSeen()]).toEqual([true, false, false]);
    });
});
