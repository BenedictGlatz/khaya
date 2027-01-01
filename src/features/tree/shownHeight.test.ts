import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Tree } from '@core/tree';
import { loadShownHeight, saveShownHeight } from './shownHeight';

const tree = (heightCm: number, id = 'phone'): Tree => ({ planting: { id, seed: 'moon', plantedAt: '2027-01-01' }, heightCm, todayCm: 0, waitingPoints: 0, todayPoints: 0 });

beforeEach(() => AsyncStorage.clear());

it('takes the tree as it is on a device that never showed it', async () => {
    expect(await loadShownHeight(tree(600))).toBe(600);
});

it('remembers the height last shown when the tree grew elsewhere', async () => {
    await saveShownHeight(tree(470), 470);
    expect(await loadShownHeight(tree(560))).toBe(470);
});

it('never says more than the tree has, as after an older backup', async () => {
    await saveShownHeight(tree(560), 560);
    expect(await loadShownHeight(tree(300))).toBe(300);
});

it('begins anew with another tree, and with an unreadable note', async () => {
    await saveShownHeight(tree(470), 470);
    expect(await loadShownHeight(tree(560, 'pc'))).toBe(560);
    await AsyncStorage.setItem('@app_tree_shown', '{broken');
    expect(await loadShownHeight(tree(560))).toBe(560);
});
