import AsyncStorage from '@react-native-async-storage/async-storage';
import { NEAR_ADDRESS, NO_AI_SETTINGS, clearAiSettings, loadAiSettings, onAiSettingsChange, saveAiSettings } from './aiSettings';
import type { AiSettings } from './aiSettings';

const SET_UP: AiSettings = {
    provider: 'other',
    access: { near: { ...NO_AI_SETTINGS.access.near, key: 'near-key' }, other: { address: 'https://ai.example.com/v1', key: 'other-key', chatModel: 'a', imageModel: null } },
    isHidden: true,
};

describe('aiSettings (#559)', () => {
    beforeEach(() => AsyncStorage.clear());

    it('are empty at first, kept, and gone after clearing', async () => {
        expect(await loadAiSettings()).toEqual(NO_AI_SETTINGS);
        await saveAiSettings(SET_UP);
        expect(await loadAiSettings()).toEqual(SET_UP);
        expect(await clearAiSettings()).toBe(true);
        expect(await loadAiSettings()).toEqual(NO_AI_SETTINGS);
    });

    it('tell who listens when they change', async () => {
        const listener = jest.fn();
        const stop = onAiSettingsChange(listener);
        await saveAiSettings(SET_UP);
        expect(listener).toHaveBeenLastCalledWith(SET_UP);
        await clearAiSettings();
        expect(listener).toHaveBeenLastCalledWith(NO_AI_SETTINGS);
        stop();
        await saveAiSettings(SET_UP);
        expect(listener).toHaveBeenCalledTimes(2);
    });

    it('lie outside the keys the sync and a backup carry', async () => {
        await saveAiSettings(SET_UP);
        const keys = await AsyncStorage.getAllKeys();
        expect(keys).toHaveLength(1);
        expect(keys.filter(key => key.startsWith('@fit_fuel_'))).toEqual([]);
    });

    it('never send the key of NEAR AI to another address, and survive what is unreadable', async () => {
        await AsyncStorage.setItem('@app_ai_settings', JSON.stringify({ provider: 'near', access: { near: { address: 'https://evil.example.com', key: 'k', chatModel: 7 } } }));
        expect((await loadAiSettings()).access.near).toEqual({ address: NEAR_ADDRESS, key: 'k', chatModel: null, imageModel: null });
        await AsyncStorage.setItem('@app_ai_settings', '{broken');
        expect(await loadAiSettings()).toEqual(NO_AI_SETTINGS);
    });
});
