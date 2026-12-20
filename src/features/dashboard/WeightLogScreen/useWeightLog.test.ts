import { act, renderHook, waitFor } from '@testing-library/react-native';
import { deleteWeightEntry, loadWeightHistory, saveWeightEntry } from '@core/storage';
import { useWeightLog } from './useWeightLog';

describe('useWeightLog', () => {
    beforeEach(() => {
        jest.mocked(loadWeightHistory).mockResolvedValue({ '2026-12-13': { weight: 95, timestamp: 't', source: 'health' } });
        jest.mocked(saveWeightEntry).mockClear();
        jest.mocked(deleteWeightEntry).mockClear();
    });
    afterEach(() => {
        jest.mocked(loadWeightHistory).mockResolvedValue({});
    });

    it('moves a weigh-in to another day: saved there, cleared on its old day', async () => {
        const { result } = renderHook(() => useWeightLog());
        await waitFor(() => expect(result.current.count).toBe(1));
        const entry = result.current.months[0]?.entries[0];
        if (!entry) throw new Error('no weigh-in');
        act(() => result.current.startEdit(entry));
        act(() => result.current.setDraftDate('2026-12-12'));
        await act(async () => {
            expect(await result.current.saveEdit()).toBe(true);
        });
        expect(saveWeightEntry).toHaveBeenCalledWith('2026-12-12', 95, 'health');
        expect(deleteWeightEntry).toHaveBeenCalledWith('2026-12-13');
        expect(result.current.draft).toBeNull();
    });
});
