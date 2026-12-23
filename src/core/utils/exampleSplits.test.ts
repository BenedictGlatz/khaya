import { loadTrainingSplits, saveTrainingSplit } from '@core/storage';
import type { TrainingSplit } from '@core/training';
import { addExampleSplits } from './exampleSplits';

const saved = (): TrainingSplit[] => jest.mocked(saveTrainingSplit).mock.calls.map(([split]) => split);

beforeEach(() => jest.mocked(saveTrainingSplit).mockClear());

it('adds the example plans in order, and only those that are missing', async () => {
    expect(await addExampleSplits()).toBe(4);
    const all = saved();
    expect(all.map(split => split.days.length)).toEqual([4, 4, 5, 5]);
    expect(all.map(split => split.createdAt)).toEqual(all.map(split => split.createdAt).sort());

    jest.mocked(loadTrainingSplits).mockResolvedValueOnce(all.slice(1));
    jest.mocked(saveTrainingSplit).mockClear();
    expect(await addExampleSplits()).toBe(1);
    expect(saved()[0]?.name).toBe(all[0]?.name);
});

it('tells when a plan could not be saved', async () => {
    jest.mocked(saveTrainingSplit).mockResolvedValueOnce(false);
    expect(await addExampleSplits()).toBeNull();
});
