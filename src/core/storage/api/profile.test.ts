import { phaseDateToStore } from '@core/utils/phaseDates';
import { addDays, toLocalISODate } from '@core/utils/dates';
import { loadUserProfileFromDB, loadWeightHistoryFromDB } from '../database';
import { loadUserProfile } from './profile';

jest.mock('../database', () => ({ initDatabase: jest.fn(() => Promise.resolve(true)), loadUserProfileFromDB: jest.fn(), loadWeightHistoryFromDB: jest.fn(() => Promise.resolve({})), saveUserProfileToDB: jest.fn() }));

const endingIn = (days: number): never => ({
    name: 'Me', weight: 90, settings: { goalPhase: 'maintenance', phaseEndDate: phaseDateToStore(toLocalISODate(addDays(new Date(), days))), plannedPhases: [{ phase: 'cut', weeks: 12 }] },
}) as never;

describe('loadUserProfile', () => {
    it('has the planned phase running once its day has come (#637)', async () => {
        jest.mocked(loadUserProfileFromDB).mockResolvedValue(endingIn(-1));
        expect((await loadUserProfile())?.settings).toMatchObject({ goalPhase: 'cut', plannedPhases: [], phaseStartDate: phaseDateToStore(toLocalISODate(new Date())) });
    });

    it('reads the weigh-ins only then', async () => {
        jest.mocked(loadWeightHistoryFromDB).mockClear();
        jest.mocked(loadUserProfileFromDB).mockResolvedValue(endingIn(0));
        expect((await loadUserProfile())?.settings.goalPhase).toBe('maintenance');
        jest.mocked(loadUserProfileFromDB).mockResolvedValue(null);
        expect(await loadUserProfile()).toBeNull();
        expect(loadWeightHistoryFromDB).not.toHaveBeenCalled();
    });
});
