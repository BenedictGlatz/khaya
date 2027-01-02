import { useCallback, useEffect, useRef, useState } from 'react';
import { callTool, countTurn, fetchModels, hearingModel, noteLimitTold, openToolbox, pickPhoto, recordSpeech, runTurn, systemPrompt, transcribe } from '@core/ai';
import type { AiModel, AiProblem, ChatMessage } from '@core/ai';
import { playSound } from '@core/sound';
import { NO_AI_SETTINGS, loadAiSettings, onAiSettingsChange, saveAiSettings } from '@core/storage';
import type { AiAccess, AiSettings } from '@core/storage';
import { getSyncSnapshot, syncNow, takeRecords, undoChanges } from '@core/sync';
import type { Records } from '@core/sync';
import { toLocalISODate } from '@core/utils/dates';
import i18n from '@i18n/i18n';
import { afterPaint } from './assistantMotion';
import type { Assistant, AssistantView, Missing, Trouble } from './assistantTypes';
import { isBusy } from './assistantTypes';
import words from './assistantWords.i18n';
import { createConsent } from './consent';
import { localTime } from './localTime';
import { isDeleting, linesOf, loadNames, questionOf, subjectOf } from './toolText';
import type { ToolLine } from './toolText';
import { useBabble } from './useBabble';
import { useTurns } from './useTurns';

// A conversation goes on for so long after its last answer.
const REMEMBER_MS = 10 * 60 * 1000;
const CLOSED: AssistantView = { kind: 'closed' };

const missingIn = ({ access, provider }: AiSettings): Missing | null => {
    const { key, chatModel } = access[provider];
    return !key ? 'key' : !chatModel ? 'model' : null;
};

/**
 * The chameleon as the app's AI (#559): listens or reads, lets the AI work with the user's data, asks before
 * something is lost, shows what was changed and takes it back. Used once in the app, by `AssistantProvider`.
 * @returns What happens right now, the conversation and the actions
 */
export const useAssistant = (): Assistant => {
    const [view, setView] = useState<AssistantView>(CLOSED);
    const [isHidden, setIsHidden] = useState<boolean | null>(null);
    const [missing, setMissing] = useState<Missing | null>('key');
    const [draft, setDraft] = useState('');
    const [undoableTurn, setUndoableTurn] = useState<string | null>(null);
    const settings = useRef(NO_AI_SETTINGS);
    const running = useRef<AbortController | null>(null);
    const decision = useRef<((isAgreed: boolean) => void) | null>(null);
    // What the model knows of the talk, which began at `talk`. The page shows more than that (ADR 0095).
    const memory = useRef<{ history: readonly ChatMessage[]; at: number; talk: number }>({ history: [], at: 0, talk: 0 });
    const models = useRef<{ address: string; list: readonly AiModel[] } | null>(null);
    const undoable = useRef<{ before: Records; after: Records; turn: string } | null>(null);
    const { babble, hush } = useBabble();

    const cancel = useCallback((): void => {
        running.current?.abort();
        running.current = null;
        decision.current?.(false);
        decision.current = null;
        hush();
    }, [hush]);

    const forget = useCallback((): void => {
        cancel();
        memory.current = { history: [], at: 0, talk: 0 };
        undoable.current = null;
        setUndoableTurn(null);
        setView(CLOSED);
    }, [cancel]);
    const conversation = useTurns(forget);

    // Read ahead, so the microphone starts straight from the tap as browsers ask for.
    useEffect(() => {
        const take = (stored: AiSettings): void => {
            settings.current = stored;
            setIsHidden(stored.isHidden);
            setMissing(missingIn(stored));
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
        const controller = new AbortController();
        running.current = controller;
        return controller;
    };

    // Before anything was understood: nothing of it goes into the conversation.
    const fail = (trouble: Trouble): void => setView({ kind: 'trouble', trouble, lines: [], canUndo: false, turn: null });

    const failTurn = async (turn: string, trouble: Trouble, lines: readonly ToolLine[] = []): Promise<void> => {
        await conversation.end(turn, { text: i18n.t(`${words.namespace}:${trouble}`), isTrouble: true, lines });
        setView({ kind: 'trouble', trouble, lines, canUndo: undoable.current?.turn === turn, turn });
    };

    const modelsOf = async (ai: AiAccess): Promise<readonly AiModel[] | AiProblem> => {
        if (models.current?.address === ai.address) return models.current.list;
        const answer = await fetchModels(ai);
        if (!answer.ok) return answer.problem;
        models.current = { address: ai.address, list: answer.value };
        return answer.value;
    };

    const isSetUp = (): boolean => {
        const lack = missingIn(settings.current);
        if (lack) setView({ kind: 'setup', missing: lack });
        return lack === null;
    };

    const ask = (use: Parameters<typeof questionOf>[0], line: ToolLine, turn: string): Promise<boolean> => new Promise(resolve => {
        decision.current = resolve;
        setView({ kind: 'asking', tool: use.tool.name, question: questionOf(use), line, turn });
    });

    const work = async (said: string, controller: AbortController, photo?: string): Promise<void> => {
        const { signal } = controller;
        // After a pause the model starts afresh.
        const at = Date.now();
        if (at - memory.current.at >= REMEMBER_MS) memory.current = { history: [], at, talk: at };
        const { history, talk } = memory.current;
        const turnId = conversation.begin({ said, photo, talk });
        setView({ kind: 'working', said, turn: turnId });
        // The tools work on the account's data, so what was entered here a moment ago has to be there first.
        await syncNow();
        if (signal.aborted) return;
        const { status } = getSyncSnapshot();
        if (status !== 'synced') return failTurn(turnId, status === 'offline' ? 'offline' : status === 'signed-out' ? 'signedOut' : 'tools');
        const ai = access();
        const [toolbox, list, names, before] = await Promise.all([openToolbox(), modelsOf(ai), loadNames(), takeRecords()]);
        if (signal.aborted) return;
        if (!toolbox.ok) return failTurn(turnId, toolbox.problem);
        if (typeof list === 'string') return failTurn(turnId, list);
        if (photo && list.find(({ id }) => id === ai.chatModel)?.readsPhotos === false) return failTurn(turnId, 'cannotSee');

        const now = new Date();
        const today = toLocalISODate(now);
        const turn = await runTurn({
            access: ai,
            price: list.find(({ id }) => id === ai.chatModel)?.price ?? null,
            system: systemPrompt({ language: i18n.language === 'de' ? 'de' : 'en', now: localTime(now), instructions: toolbox.value.instructions }),
            toolbox: toolbox.value,
            callTool,
            history,
            text: said,
            photo,
            confirm: createConsent(async use => {
                const isAgreed = await ask(use, subjectOf(use, names, today), turnId);
                if (!signal.aborted) setView({ kind: 'working', said, turn: turnId });
                return isAgreed;
            }),
            signal,
        });
        // Deleted meanwhile: then nothing of it is remembered either.
        if (memory.current.talk === talk) memory.current = { history: turn.history, at: Date.now(), talk };
        const passedLimit = await countTurn(turn.dollars);

        if (turn.changes.length > 0) {
            await syncNow();
            const after = await takeRecords();
            undoable.current = before && after ? { before, after, turn: turnId } : null;
            setUndoableTurn(undoable.current?.turn ?? null);
        }
        const lines = turn.changes.flatMap(change => linesOf(change, names, today));
        const isAnswered = turn.end === 'answered';
        // Another request was started, or it was closed and nothing has to be told.
        const isOver = running.current !== controller && (running.current !== null || turn.changes.length === 0);
        if (running.current === controller) running.current = null;
        if (turn.end !== 'answered' && !isOver) return failTurn(turnId, turn.end, lines);
        await conversation.end(turnId, { text: isAnswered ? turn.text : i18n.t(`${words.namespace}:${turn.end}`), isTrouble: !isAnswered, lines });
        if (isOver) return;
        setView({ kind: 'answer', text: turn.text, lines, canUndo: undoable.current?.turn === turnId, passedLimit });
        if (passedLimit !== null) void noteLimitTold();
        const hasDeleted = turn.changes.some(({ tool }) => isDeleting(tool.name));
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
        setView({ kind: 'working', said: '', turn: null });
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
        if (!text.trim() && !photo) return;
        setDraft('');
        if (isSetUp()) void work(text.trim(), begin(), photo);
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
            if (picked.photo === null && picked.isUnreadable) return { kind: 'trouble', trouble: 'photoUnreadable', lines: [], canUndo: false, turn: null };
            return { kind: 'typing', photo: picked.photo ?? before };
        }));
    };

    const dropPhoto = (): void => setView(now => (now.kind === 'typing' ? CLOSED : now));

    const decide = (isAgreed: boolean): void => {
        const answer = decision.current;
        decision.current = null;
        answer?.(isAgreed);
    };

    const undo = (): void => {
        const changes = undoable.current;
        undoable.current = null;
        setUndoableTurn(null);
        hush();
        if (!changes) return;
        void undoChanges(changes.before, changes.after).then(isDone => {
            if (isDone) {
                playSound('untick');
                conversation.markUndone(changes.turn);
            }
            setView({ kind: 'undone', isDone });
        });
    };

    const close = (): void => {
        cancel();
        // What was written in the bubble goes with it; on the page it waits in its field.
        if (view.kind === 'typing') setDraft('');
        setView(CLOSED);
    };

    const leave = useCallback((): void => setView(now => (isBusy(now) || now.kind === 'asking' ? now : CLOSED)), []);

    const hide = (): void => {
        cancel();
        void saveAiSettings({ ...settings.current, isHidden: true });
        setView({ kind: 'hidden' });
    };

    const { turns, photos } = conversation;
    return {
        view, isHidden, missing, turns, photos, undoableTurn, draft,
        write: setDraft, hide, speak, type, takePhoto, dropPhoto, send, decide, undo, close, leave,
    };
};
