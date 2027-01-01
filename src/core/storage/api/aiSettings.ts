// What the AI chat needs (#559, ADR 0087). It holds API keys, so it is kept outside the app's data keys:
// neither the sync nor a backup carries it, and nothing here is ever logged.
import AsyncStorage from '@react-native-async-storage/async-storage';

const AI_SETTINGS_KEY = '@app_ai_settings';

/** The providers to choose from: NEAR AI, or any other one that speaks the OpenAI format. */
export const AI_PROVIDERS = ['near', 'other'] as const;
/** One of {@link AI_PROVIDERS}. */
export type AiProvider = (typeof AI_PROVIDERS)[number];

/** What is kept for one provider. Each has a key of its own, so that none is ever sent to another provider. */
export interface AiAccess {
    /** Where the provider answers, such as `https://cloud-api.near.ai/v1`. */
    address: string;
    /** The API key, or '' without one. */
    key: string;
    /** The id of the model that answers in the chat, or null until one is chosen. */
    chatModel: string | null;
    /** The id of the model that draws the dishes, or null for the one of the chat. */
    imageModel: string | null;
}

/** Everything about the AI chat on this device. */
export interface AiSettings {
    provider: AiProvider;
    access: Readonly<Record<AiProvider, AiAccess>>;
    /** The chameleon does not sit on the bottom bar: for who uses no key of their own. */
    isHidden: boolean;
}

/** Where NEAR AI Cloud answers. */
export const NEAR_ADDRESS = 'https://cloud-api.near.ai/v1';

/** Nothing set up yet. */
export const NO_AI_SETTINGS: AiSettings = {
    provider: 'near',
    access: {
        near: { address: NEAR_ADDRESS, key: '', chatModel: null, imageModel: null },
        other: { address: '', key: '', chatModel: null, imageModel: null },
    },
    isHidden: false,
};

const listeners = new Set<(settings: AiSettings) => void>();

/**
 * Tells when the settings of the AI changed on this device.
 * @param listener - Called with the new settings
 * @returns A function that stops telling
 */
export const onAiSettingsChange = (listener: (settings: AiSettings) => void): (() => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

const tell = (settings: AiSettings): void => listeners.forEach(listener => listener(settings));

const textIn = (value: unknown): string => (typeof value === 'string' ? value : '');
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const readAccess = (stored: unknown, address?: string): AiAccess => {
    const access = isObject(stored) ? stored : {};
    return {
        address: address ?? textIn(access.address),
        key: textIn(access.key),
        chatModel: textIn(access.chatModel) || null,
        imageModel: textIn(access.imageModel) || null,
    };
};

/**
 * Loads what is set up for the AI chat on this device.
 * @returns The settings, empty ones when nothing is stored or readable
 */
export const loadAiSettings = async (): Promise<AiSettings> => {
    try {
        const stored: unknown = JSON.parse(await AsyncStorage.getItem(AI_SETTINGS_KEY) ?? 'null');
        if (!isObject(stored)) return NO_AI_SETTINGS;
        const access = isObject(stored.access) ? stored.access : {};
        return {
            provider: stored.provider === 'other' ? 'other' : 'near',
            access: { near: readAccess(access.near, NEAR_ADDRESS), other: readAccess(access.other) },
            isHidden: stored.isHidden === true,
        };
    } catch {
        return NO_AI_SETTINGS;
    }
};

/**
 * Keeps what is set up for the AI chat, on this device only.
 * @param settings - The settings
 * @returns True if stored
 */
export const saveAiSettings = async (settings: AiSettings): Promise<boolean> => {
    try {
        await AsyncStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(settings));
        tell(settings);
        return true;
    } catch {
        return false;
    }
};

/**
 * Forgets everything about the AI chat, the keys of all providers included.
 * @returns True if it is gone
 */
export const clearAiSettings = async (): Promise<boolean> => {
    try {
        await AsyncStorage.removeItem(AI_SETTINGS_KEY);
        tell(NO_AI_SETTINGS);
        return true;
    } catch {
        return false;
    }
};
