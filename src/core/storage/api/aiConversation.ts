// What was said with the chameleon (#614, ADR 0095). Kept on this device only, outside the app's data keys like the
// key it is paid with: neither the sync nor a backup carries it. Photos are not kept.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AI_TURNS_KEPT } from '@core/constants';
import { oneAfterOther } from './oneAfterOther';

const AI_CONVERSATION_KEY = '@app_ai_conversation';

/** One line on what was changed, such as Water and +2 glasses. */
export interface AiTurnLine {
    label: string;
    value: string;
}

/** What the chameleon answered. */
export interface AiTurnAnswer {
    /** What it said, or why there is no answer. */
    text: string;
    /** There is no answer: it was cancelled or failed. What was changed before that is in the lines. */
    isTrouble: boolean;
    lines: readonly AiTurnLine[];
    /** The changes were taken back. */
    isUndone: boolean;
}

/** One turn: something the user said, and what came of it. */
export interface AiTurn {
    id: string;
    /** When it was said, in milliseconds. */
    at: number;
    /** When the talk began that it belongs to. The model knows only what was said in the same talk. */
    talk: number;
    /** May be '' with a photo. */
    said: string;
    hasPhoto: boolean;
    /** Null while it is worked on, and when the app was closed before the end. */
    answer: AiTurnAnswer | null;
}

const listeners = new Set<(turns: readonly AiTurn[]) => void>();

/**
 * Tells when the conversation changed on this device.
 * @param listener - Called with all turns; with none when it was deleted
 * @returns A function that stops telling
 */
export const onAiConversationChange = (listener: (turns: readonly AiTurn[]) => void): (() => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

const tell = (turns: readonly AiTurn[]): void => listeners.forEach(listener => listener(turns));

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const textIn = (value: unknown): string => (typeof value === 'string' ? value : '');
const listIn = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const readAnswer = (stored: unknown): AiTurnAnswer | null => (isObject(stored) ? {
    text: textIn(stored.text),
    isTrouble: stored.isTrouble === true,
    lines: listIn(stored.lines).filter(isObject).map(({ label, value }) => ({ label: textIn(label), value: textIn(value) })),
    isUndone: stored.isUndone === true,
} : null);

const readTurn = (stored: unknown): AiTurn[] => {
    if (!isObject(stored) || typeof stored.id !== 'string' || typeof stored.at !== 'number') return [];
    return [{
        id: stored.id,
        at: stored.at,
        talk: typeof stored.talk === 'number' ? stored.talk : stored.at,
        said: textIn(stored.said),
        hasPhoto: stored.hasPhoto === true,
        answer: readAnswer(stored.answer),
    }];
};

/**
 * Loads what was said with the chameleon on this device.
 * @returns The turns, the oldest first; none when nothing is stored or readable
 */
export const loadAiConversation = async (): Promise<readonly AiTurn[]> => {
    try {
        return listIn(JSON.parse(await AsyncStorage.getItem(AI_CONVERSATION_KEY) ?? 'null')).flatMap(readTurn);
    } catch {
        return [];
    }
};

// A turn may end while the user deletes the conversation, and must not bring it back.
const inTurn = oneAfterOther();

/**
 * Changes the conversation, on this device only. Only the last turns are kept.
 * @param change - Makes the new turns from the stored ones; the same list again when nothing changes
 * @returns The new turns, also when they could not be stored
 */
export const updateAiConversation = (change: (turns: readonly AiTurn[]) => readonly AiTurn[]): Promise<readonly AiTurn[]> => inTurn(async () => {
    const stored = await loadAiConversation();
    const changed = change(stored);
    if (changed === stored) return stored;
    const next = changed.slice(-AI_TURNS_KEPT);
    try {
        await AsyncStorage.setItem(AI_CONVERSATION_KEY, JSON.stringify(next));
    } catch {
        // Not stored: it is still shown until the next turn.
    }
    tell(next);
    return next;
});

/**
 * Forgets everything that was said.
 * @returns True if it is gone
 */
export const clearAiConversation = (): Promise<boolean> => inTurn(async () => {
    try {
        await AsyncStorage.removeItem(AI_CONVERSATION_KEY);
        tell([]);
        return true;
    } catch {
        return false;
    }
});
