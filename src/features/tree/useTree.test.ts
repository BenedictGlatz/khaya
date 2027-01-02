import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { loadTreeRecords, onTreeChange, plantSeed, waterTree } from '@core/storage';
import type { TreeRecords } from '@core/tree';
import { addDays, toLocalISODate } from '@core/utils/dates';
import { useTree } from './useTree';

const load = loadTreeRecords as jest.MockedFunction<typeof loadTreeRecords>;
const water = waterTree as jest.MockedFunction<typeof waterTree>;
const plant = plantSeed as jest.MockedFunction<typeof plantSeed>;
const today = toLocalISODate(new Date());
// Counted from today: a date written out would be today itself one day.
const daysAgo = (days: number): string => toLocalISODate(addDays(new Date(), -days));
const planted: TreeRecords = { plantings: { phone: { seed: 'curl', plantedAt: daysAgo(2) } }, waterings: { a: { date: daysAgo(1), points: 100 } }, points: { [daysAgo(1)]: 100, [today]: 40 } };

beforeEach(async () => {
    await AsyncStorage.clear();
    load.mockResolvedValue(planted);
    water.mockResolvedValue(true);
});

const renderTree = async () => {
    const hook = renderHook(() => useTree());
    await waitFor(() => expect(hook.result.current.tree).not.toBeUndefined());
    return hook;
};

it('adds the tree up from what is stored', async () => {
    const { result } = await renderTree();
    expect(result.current.tree).toMatchObject({ heightCm: 100, todayCm: 0, waitingPoints: 40 });
    expect(result.current.shownCm).toBe(100);
});

it('starts from the height last shown on this device', async () => {
    const first = await renderTree();
    await act(async () => first.result.current.markShown(100));
    first.unmount();
    load.mockResolvedValue({ ...planted, waterings: { ...planted.waterings, b: { date: today, points: 30 } } });
    const { result } = await renderTree();
    expect(result.current.tree?.heightCm).toBe(130);
    expect(result.current.shownCm).toBe(100);
});

it('shows a watering at once and takes it back when it could not be stored', async () => {
    const { result } = await renderTree();
    let answer: (isStored: boolean) => void = () => undefined;
    water.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    let done: Promise<boolean> = Promise.resolve(false);
    act(() => { done = result.current.water(40); });
    expect(result.current.tree).toMatchObject({ heightCm: 140, todayCm: 40, waitingPoints: 0 });
    await act(async () => {
        answer(false);
        expect(await done).toBe(false);
    });
    expect(result.current.tree).toMatchObject({ heightCm: 100, waitingPoints: 40 });
});

it('does not let a reading from before a watering take it back (#618)', async () => {
    const { result } = await renderTree();
    let read: (records: TreeRecords) => void = () => undefined;
    load.mockReturnValueOnce(new Promise((resolve) => { read = resolve; }));
    act(() => { jest.mocked(onTreeChange).mock.calls.at(-1)?.[0](); });
    water.mockReturnValue(new Promise(() => undefined));
    act(() => { void result.current.water(40); });
    await act(async () => { read(planted); });
    expect(result.current.tree).toMatchObject({ heightCm: 140, waitingPoints: 0 });
});

it('says when the tree cannot be read instead of offering to plant', async () => {
    load.mockResolvedValue(null);
    const { result } = await renderTree();
    expect(result.current.tree).toBeNull();
});

it('plants and reads what is planted now', async () => {
    load.mockResolvedValue({ plantings: {}, waterings: {}, points: {} });
    const { result } = await renderTree();
    expect(result.current.tree?.planting).toBeNull();
    load.mockResolvedValue(planted);
    await act(async () => { expect(await result.current.plant('moon')).toBe(true); });
    expect(plant).toHaveBeenCalledWith('moon', expect.any(Date));
    // Another device was first.
    expect(result.current.tree?.planting?.seed).toBe('curl');
});
