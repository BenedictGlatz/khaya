import { useCallback, useEffect, useRef, useState } from 'react';
import { callTool, countTurn, fetchModels, hearingModel, noteLimitTold, openToolbox, pickPhoto, recordSpeech, runTurn, systemPrompt, transcribe } from '@core/ai';
import type { AiModel, AiProblem, ChatMessage, ToolboxProblem } from '@core/ai';
import { playSound, syllablesOf } from '@core/sound';
import { NO_AI_SETTINGS, loadAiSettings, onAiSettingsChange, saveAiSettings } from '@core/storage';
import type { AiAccess, AiSettings } from '@core/storage';
import { getSyncSnapshot, syncNow, takeRecords, undoChanges } from '@core/sync';
import type { Records } from '@core/sync';
import { toLocalISODate } from '@core/utils/dates';
import i18n from '@i18n/i18n';
import { afterPaint } from './assistantMotion';
import { createConsent } from './consent';
import { localTime } from './localTime';
import { linesOf, loadNames, questionOf, subjectOf } from './toolText';
import type { ToolLine } from './toolText';

/** Why there is no answer, as the texts of the bubble name it. */
export type Trouble = AiProblem | ToolboxProblem | 'nothingHeard' | 'noMicrophone' | 'microphoneDenied' | 'cannotHear' | 'cannotSee' | 'photoUnreadable' | 'tooLong';

/** What the bubble shows. */
export type AssistantView =
    | { kind: 'closed' }
    /** No key or no model yet. */
    | { kind: 'setup'; missing: 'key' | 'model' }
    | { kind: 'listening' }
    /** With a photo to send along; `isPicking` while the browser's own picker is open. */
    | { kind: 'typing'; photo?: string; isPicking?: boolean }
    | { kind: 'working'; said: string }
    | { kind: 'asking'; tool: string; question: string; line: ToolLine }
    /** `passedLimit`: the month's limit in US dollars, when this is the moment to say that it is passed. */
    | { kind: 'answer'; text: string; lines: readonly ToolLine[]; canUndo: boolean; passedLimit: number | null }
    /** The changes made before it was cancelled or failed are still shown. */
    | { kind: 'trouble'; trouble: Trouble | 'cancelled'; lines: readonly ToolLine[]; canUndo: boolean }
    | { kind: 'undone'; isDone: boolean }
    /** It was sent away, and says where it can be called back. */
    | { kind: 'hidden' };

/** What the chameleon can do. */
export interface Assistant {
    view: AssistantView;
    /** Whether it is to sit on the bar; null until that is known. */
    isHidden: boolean | null;
    /** Takes it off the bar until the settings bring it back. */
    hide: () => void;
    /** Listens, and carries out what was said. */
    speak: () => void;
    /** Opens the bubble to type in. */
    type: () => void;
    /** Lets the user take or choose a photo, to send with a few words or without. */
    takePhoto: () => void;
    /** Carries out what was typed, with the photo if there is one. */
    send: (text: string) => void;
    /** Answers the question before something is deleted or replaced. */
    decide: (isAgreed: boolean) => void;
    undo: () => void;
    /** Closes the bubble. While it listens or works, this cancels. */
    close: () => void;
}

// A conversation goes on for so long after its last answer.
const REMEMBER_MS = 10 * 60 * 1000;
// Between the catch of the tongue and the first syllable.
const AFTER_CATCH_MS = 240;
const CLOSED: AssistantView = { kind: 'closed' };

/**
 * The chameleon as the app's AI (#559): listens or reads, lets the AI work with the user's data, asks before
 * something is lost, shows what was changed and takes it back.
 * @returns The view of the bubble and the actions
 */
export const useAssistant = (): Assistant => {
    const [view, setView] = useState<AssistantView>(CLOSED);
    const [isHidden, setIsHidden] = useState<boolean | null>(null);
    const settings = useRef(NO_AI_SETTINGS);
    const running = useRef<AbortController | null>(null);
    const decision = useRef<((isAgreed: boolean) => void) | null>(null);
    const memory = useRef<{ history: readonly ChatMessage[]; at: number }>({ history: [], at: 0 });
    const models = useRef<{ address: string; list: readonly AiModel[] } | null>(null);
    const undoable = useRef<{ before: Records; after: Records } | null>(null);
    const syllables = useRef<ReturnType<typeof setTimeout>[]>([]);

    const hush = useCallback((): void => {
        syllables.current.forEach(clearTimeout);
        syllables.current = [];
    }, []);

    const babble = (text: string, isCatch: boolean): void => {
        hush();
        if (isCatch) playSound('catch');
        const start = isCatch ? AFTER_CATCH_MS : 0;
        syllables.current = syllablesOf(text).map(({ sound, at, rate }) => setTimeout(() => playSound(sound, rate), start + at));
    };

    const cancel = useCallback((): void => {
        running.current?.abort();
        running.current = null;
        decision.current?.(false);
        decision.current = null;
        hush();
    }, [hush]);

    // Read ahead, so the microphone starts straight from the tap as browsers ask for.
    useEffect(() => {
        const take = (stored: AiSettings): void => {
            settings.current = stored;
            setIsHidden(stored.isHidden);
        };
        void loadAiSettings().then(take);
        const stopListening = onAiSettingsChange(take);
        return () => {
            stopListening();
            cancel();
        };
    }, [cancel]);

    const access = (): AiAccess => settings.current.access[settings.current.provider];

    const begin = (): AbortController => {
        cancel();
        undoable.current = null;
        const controller = new AbortController();
        running.current = controller;
        return controller;
    };

    const fail = (trouble: Trouble): void => setView({ kind: 'trouble', trouble, lines: [], canUndo: false });

    const modelsOf = async (ai: AiAccess): Promise<readonly AiModel[] | AiProblem> => {
        if (models.current?.address === ai.address) return models.current.list;
        const answer = await fetchModels(ai);
        if (!answer.ok) return answer.problem;
        models.current = { address: ai.address, list: answer.value };
        return answer.value;
    };

    const isSetUp = (): boolean => {
        const { key, chatModel } = access();
        if (key && chatModel) return true;
        setView({ kind: 'setup', missing: key ? 'model' : 'key' });
        return false;
    };

    const ask = (use: Parameters<typeof questionOf>[0], line: ToolLine): Promise<boolean> => new Promise(resolve => {
        decision.current = resolve;
        setView({ kind: 'asking', tool: use.tool.name, question: questionOf(use), line });
    });

    const work = async (said: string, controller: AbortController, photo?: string): Promise<void> => {
        const { signal } = controller;
        setView({ kind: 'working', said });
        // The tools work on the account's data, so what was entered here a moment ago has to be there first.
        await syncNow();
        if (signal.aborted) return;
        const { status } = getSyncSnapshot();
        if (status !== 'synced') return fail(status === 'offline' ? 'offline' : status === 'signed-out' ? 'signedOut' : 'tools');
        const ai = access();
        const [toolbox, list, names, before] = await Promise.all([openToolbox(), modelsOf(ai), loadNames(), takeRecords()]);
        if (signal.aborted) return;
        if (!toolbox.ok) return fail(toolbox.problem);
        if (typeof list === 'string') return fail(list);
        if (photo && list.find(({ id }) => id === ai.chatModel)?.readsPhotos === false) return fail('cannotSee');

        const now = new Date();
        const today = toLocalISODate(now);
        const isRemembered = Date.now() - memory.current.at < REMEMBER_MS;
        const turn = await runTurn({
            access: ai,
            price: list.find(({ id }) => id === ai.chatModel)?.price ?? null,
            system: systemPrompt({ language: i18n.language === 'de' ? 'de' : 'en', now: localTime(now), instructions: toolbox.value.instructions }),
            toolbox: toolbox.value,
            callTool,
            history: isRemembered ? memory.current.history : [],
            text: said,
            photo,
            confirm: createConsent(async use => {
                const isAgreed = await ask(use, subjectOf(use, names, today));
                if (!signal.aborted) setView({ kind: 'working', said });
                return isAgreed;
            }),
            signal,
        });
        memory.current = { history: turn.history, at: Date.now() };
        const passedLimit = await countTurn(turn.dollars);

        let canUndo = false;
        if (turn.changes.length > 0) {
            await syncNow();
            const after = await takeRecords();
            if (before && after) undoable.current = { before, after };
            canUndo = undoable.current !== null;
        }
        // Another request was started, or the bubble was closed and nothing has to be told.
        if (running.current !== controller && (running.current !== null || turn.changes.length === 0)) return;
        running.current = null;
        const lines = turn.changes.flatMap(change => linesOf(change, names, today));
        if (turn.end !== 'answered') return setView({ kind: 'trouble', trouble: turn.end, lines, canUndo });
        setView({ kind: 'answer', text: turn.text, lines, canUndo, passedLimit });
        if (passedLimit !== null) void noteLimitTold();
        const hasDeleted = turn.changes.some(({ tool }) => /^(delete|clear)_/.test(tool.name));
        if (hasDeleted) playSound('gulp');
        else babble(turn.text, turn.changes.length > 0);
    };

    const hearAndWork = async (controller: AbortController): Promise<void> => {
        const { signal } = controller;
        // Opening the microphone holds up the page: the bubble and the chameleon come first.
        await afterPaint();
        if (signal.aborted) return;
        const recording = await recordSpeech(signal);
        if (signal.aborted) return;
        if (!recording.ok) {
            if (recording.problem !== 'cancelled') fail(({ nothing: 'nothingHeard', denied: 'microphoneDenied', unsupported: 'noMicrophone' } as const)[recording.problem]);
            return;
        }
        setView({ kind: 'working', said: '' });
        const ai = access();
        const list = await modelsOf(ai);
        if (signal.aborted) return;
        if (typeof list === 'string') return fail(list);
        const model = hearingModel(list);
        if (!model) return fail('cannotHear');
        const heard = await transcribe(ai, { model, audio: recording.audio, language: i18n.language }, signal);
        if (signal.aborted) return;
        if (!heard.ok) return fail(heard.problem);
        if (!heard.value) return fail('nothingHeard');
        await work(heard.value, controller);
    };

    const speak = (): void => {
        const controller = begin();
        if (!isSetUp()) return;
        setView({ kind: 'listening' });
        void hearAndWork(controller);
    };

    const type = (): void => {
        cancel();
        if (isSetUp()) setView({ kind: 'typing' });
    };

    const send = (text: string): void => {
        const photo = view.kind === 'typing' ? view.photo : undefined;
        if (text.trim() || photo) void work(text.trim(), begin(), photo);
    };

    const takePhoto = (): void => {
        cancel();
        if (!isSetUp()) return;
        const before = view.kind === 'typing' ? view.photo : undefined;
        setView({ kind: 'typing', photo: before, isPicking: true });
        // Straight from the tap: the browser opens its picker for nothing else.
        void pickPhoto().then(picked => setView(now => {
            // Closed meanwhile.
            if (now.kind !== 'typing') return now;
            if (picked.photo === null && picked.isUnreadable) return { kind: 'trouble', trouble: 'photoUnreadable', lines: [], canUndo: false };
            return { kind: 'typing', photo: picked.photo ?? before };
        }));
    };

    const decide = (isAgreed: boolean): void => {
        const answer = decision.current;
        decision.current = null;
        answer?.(isAgreed);
    };

    const undo = (): void => {
        const changes = undoable.current;
        undoable.current = null;
        hush();
        if (!changes) return;
        void undoChanges(changes.before, changes.after).then(isDone => {
            if (isDone) playSound('untick');
            setView({ kind: 'undone', isDone });
        });
    };

    const close = (): void => {
        cancel();
        setView(CLOSED);
    };

    const hide = (): void => {
        cancel();
        void saveAiSettings({ ...settings.current, isHidden: true });
        setView({ kind: 'hidden' });
    };

    return { view, isHidden, hide, speak, type, takePhoto, send, decide, undo, close };
};
