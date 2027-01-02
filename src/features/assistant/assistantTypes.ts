// What the chameleon shows and can do (#559), the same for its bubble and for the page with the conversation (#614).
import type { AiProblem, ToolboxProblem } from '@core/ai';
import type { AiTurn } from '@core/storage';
import type { ToolLine } from './toolText';

/** Why there is no answer, as `assistantWords.i18n.ts` names it. */
export type Trouble = AiProblem | ToolboxProblem | 'nothingHeard' | 'noMicrophone' | 'microphoneDenied' | 'cannotHear' | 'cannotSee' | 'photoUnreadable' | 'tooLong' | 'cancelled';

/** What is not set up yet. */
export type Missing = 'key' | 'model';

/** What happens right now. The bubble shows it; the page shows it at the end of the conversation. */
export type AssistantView =
    | { kind: 'closed' }
    /** No key or no model yet. */
    | { kind: 'setup'; missing: Missing }
    | { kind: 'listening' }
    /** With a photo to send along; `isPicking` while the browser's own picker is open. */
    | { kind: 'typing'; photo?: string; isPicking?: boolean }
    /** `turn` is the id of the turn worked on, or null while the recording is still turned into words. */
    | { kind: 'working'; said: string; turn: string | null }
    | { kind: 'asking'; tool: string; question: string; line: ToolLine; turn: string }
    /** `passedLimit`: the month's limit in US dollars, when this is the moment to say that it is passed. */
    | { kind: 'answer'; text: string; lines: readonly ToolLine[]; canUndo: boolean; passedLimit: number | null }
    /** The changes made before it was cancelled or failed are still shown. `turn` is null when nothing was understood yet. */
    | { kind: 'trouble'; trouble: Trouble; lines: readonly ToolLine[]; canUndo: boolean; turn: string | null }
    | { kind: 'undone'; isDone: boolean }
    /** It was sent away, and says where it can be called back. */
    | { kind: 'hidden' };

/** What the chameleon can do. */
export interface Assistant {
    view: AssistantView;
    /** Whether it is to sit on the bar; null until that is known. */
    isHidden: boolean | null;
    /** What is not set up yet, or null when it can talk. */
    missing: Missing | null;
    /** What was said on this device, the oldest first. */
    turns: readonly AiTurn[];
    /** The photos sent since the app was opened, by the id of their turn. */
    photos: Readonly<Record<string, string>>;
    /** The turn whose changes can still be taken back. */
    undoableTurn: string | null;
    /** What is written but not sent yet. */
    draft: string;
    write: (draft: string) => void;
    /** Takes it off the bar until the settings bring it back. */
    hide: () => void;
    /** Listens, and carries out what was said. */
    speak: () => void;
    /** Opens the bubble to type in. */
    type: () => void;
    /** Lets the user take or choose a photo, to send with a few words or without. */
    takePhoto: () => void;
    /** Leaves out the photo that was to be sent along. */
    dropPhoto: () => void;
    /** Carries out what was typed, with the photo if there is one. */
    send: (text: string) => void;
    /** Answers the question before something is deleted or replaced. */
    decide: (isAgreed: boolean) => void;
    undo: () => void;
    /** Closes the bubble. While it listens or works, this cancels. */
    close: () => void;
    /** The page was left: what is going on goes on in the bubble, and what is over does not open it. */
    leave: () => void;
}

/** Everything the bubble and the page can ask it for. */
export type AssistantActions = Pick<Assistant, 'write' | 'hide' | 'speak' | 'type' | 'takePhoto' | 'dropPhoto' | 'send' | 'decide' | 'undo' | 'close' | 'leave'>;

/**
 * Whether the chameleon listens or works, so that only cancelling makes sense.
 * @param view - What happens right now
 * @returns True while it is busy
 */
export const isBusy = ({ kind }: AssistantView): boolean => kind === 'listening' || kind === 'working';

const NEEDS_SETTINGS: ReadonlySet<Trouble> = new Set(['key', 'address', 'refused', 'cannotSee']);

/**
 * Whether a trouble is solved in the settings of the AI.
 * @param trouble - The trouble
 * @returns True if so
 */
export const needsSettings = (trouble: Trouble): boolean => NEEDS_SETTINGS.has(trouble);
