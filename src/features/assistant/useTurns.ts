import { useCallback, useEffect, useRef, useState } from 'react';
import { loadAiConversation, onAiConversationChange, updateAiConversation } from '@core/storage';
import type { AiTurn, AiTurnAnswer } from '@core/storage';

/** What the user says, as a new turn. */
export interface NewTurn {
    said: string;
    photo?: string;
    /** When the talk began that it belongs to. */
    talk: number;
}

/** The conversation, and what is written into it. */
export interface Turns {
    turns: readonly AiTurn[];
    /** The photos sent since the app was opened, by the id of their turn. They are not kept. */
    photos: Readonly<Record<string, string>>;
    /** Begins a turn and returns its id. */
    begin: (turn: NewTurn) => string;
    /** Ends a turn with its answer. */
    end: (id: string, answer: Omit<AiTurnAnswer, 'isUndone'>) => Promise<void>;
    /** Notes that a turn's changes were taken back. */
    markUndone: (id: string) => void;
}

// The same list again when the turn was deleted meanwhile, so that it does not come back.
const withAnswer = (turns: readonly AiTurn[], id: string, answerOf: (turn: AiTurn) => AiTurnAnswer | null): readonly AiTurn[] =>
    (turns.some(turn => turn.id === id) ? turns.map(turn => (turn.id === id ? { ...turn, answer: answerOf(turn) } : turn)) : turns);

/**
 * The conversation with the chameleon as it is kept on this device (#614, ADR 0095).
 * @param onDeleted - Called when it was deleted, here or in the settings
 * @returns The turns and the ways to write them
 */
export const useTurns = (onDeleted: () => void): Turns => {
    const [turns, setTurns] = useState<readonly AiTurn[]>([]);
    const [photos, setPhotos] = useState<Readonly<Record<string, string>>>({});
    const count = useRef(0);

    useEffect(() => {
        let isNewer = false;
        const stopListening = onAiConversationChange(next => {
            isNewer = true;
            setTurns(next);
            if (next.length > 0) return;
            setPhotos({});
            onDeleted();
        });
        void loadAiConversation().then(stored => { if (!isNewer) setTurns(stored); });
        return stopListening;
    }, [onDeleted]);

    const begin = useCallback(({ said, photo, talk }: NewTurn): string => {
        const at = Date.now();
        const id = `${at}-${++count.current}`;
        if (photo) setPhotos(known => ({ ...known, [id]: photo }));
        void updateAiConversation(stored => [...stored, { id, at, talk, said, hasPhoto: photo !== undefined, answer: null }]);
        return id;
    }, []);

    const end = useCallback(async (id: string, answer: Omit<AiTurnAnswer, 'isUndone'>): Promise<void> => {
        await updateAiConversation(stored => withAnswer(stored, id, () => ({ ...answer, isUndone: false })));
    }, []);

    const markUndone = useCallback((id: string): void => {
        void updateAiConversation(stored => withAnswer(stored, id, ({ answer }) => (answer ? { ...answer, isUndone: true } : null)));
    }, []);

    return { turns, photos, begin, end, markUndone };
};
