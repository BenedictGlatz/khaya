import { useSyncExternalStore } from 'react';
import { DEFAULT_SETTING_INFO, loadSettingInfo, saveSettingInfo } from '@core/storage';
import type { SettingInfo } from '@core/storage';

// One copy for the whole app: every hint on a page follows the switch at once, and a page opened later
// shows the right texts from its first frame.
let current: Readonly<SettingInfo> = DEFAULT_SETTING_INFO;
const listeners = new Set<() => void>();

const publish = (next: Readonly<SettingInfo>): void => {
    current = next;
    for (const listener of listeners) listener();
};
const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

/**
 * Reads the stored choice; the app does so at the start and after a sync.
 * @returns Resolves once it is read
 */
export const reloadSettingInfo = async (): Promise<void> => publish(await loadSettingInfo());

/**
 * Switches the hints or the studies on or off, shown at once and saved in the background.
 * @param changes - What to change
 * @returns Resolves once saved
 */
export const changeSettingInfo = async (changes: Partial<SettingInfo>): Promise<void> => {
    publish({ ...current, ...changes });
    await saveSettingInfo(current);
};

/**
 * Whether the settings show hints and studies (#400).
 * @returns The current choice, kept up to date
 */
export const useSettingInfo = (): Readonly<SettingInfo> => useSyncExternalStore(subscribe, () => current);
