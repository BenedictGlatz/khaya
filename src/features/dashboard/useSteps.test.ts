import { act, renderHook } from '@testing-library/react-native';
import { importHealthSteps } from '@core/healthImport';
import { loadStepsDays } from '@core/storage';
import { useSteps } from './useSteps';

jest.mock('@core/healthImport', () => ({ importHealthSteps: jest.fn(() => Promise.resolve(0)) }));

const TODAY = '2026-12-28';
const settle = () => act(async () => { for (let turn = 0; turn < 10; turn++) await Promise.resolve(); });

describe('useSteps', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(loadStepsDays).mockResolvedValue({ [TODAY]: { steps: 3000, cyclingMinutes: 10 } });
    });

    it('shows what is on the device while Apple Health is asked, then what it sent (#546)', async () => {
        let arrive: (changed: number) => void = () => undefined;
        jest.mocked(importHealthSteps).mockReturnValue(new Promise(resolve => { arrive = resolve; }));
        const { result } = renderHook(() => useSteps(TODAY));
        await settle();
        expect(result.current.dayOf(TODAY).steps).toBe(3000);
        jest.mocked(loadStepsDays).mockResolvedValue({ [TODAY]: { steps: 5200, cyclingMinutes: 10 } });
        arrive(1);
        await settle();
        expect(result.current.dayOf(TODAY)).toEqual({ steps: 5200, cyclingMinutes: 10 });
    });

    it('does not load again when nothing new came', async () => {
        jest.mocked(importHealthSteps).mockResolvedValue(0);
        renderHook(() => useSteps(TODAY));
        await settle();
        expect(jest.mocked(loadStepsDays).mock.calls.length).toBe(jest.mocked(importHealthSteps).mock.calls.length);
    });
});
