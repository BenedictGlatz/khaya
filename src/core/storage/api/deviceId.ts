import AsyncStorage from '@react-native-async-storage/async-storage';

// Outside the app's data keys: neither the sync nor a backup carries it to another device.
const DEVICE_ID_KEY = '@app_device_id';

let known: Promise<string> | null = null;

const readOrCreate = async (): Promise<string> => {
    const stored = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (stored) return stored;
    const created = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    await AsyncStorage.setItem(DEVICE_ID_KEY, created);
    return created;
};

/**
 * A name for this device, made up at the first use. It tells the records apart that several devices add
 * for the same day, and says nothing about the device or its user. A device that forgets it gets a new one.
 * @returns The id
 */
export const loadDeviceId = (): Promise<string> => {
    known ??= readOrCreate().catch((error: unknown) => {
        // The next call tries again.
        known = null;
        throw error;
    });
    return known;
};
