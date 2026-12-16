/**
 * The user's notes for Claude (#233): planning preferences in their own words,
 * written in the app (Settings → Claude) and synced as an app setting. Claude
 * gets them with the instructions when it connects, like an extra system
 * prompt, reads them with get_planning_notes and changes them with
 * update_planning_notes when the user asks it to remember something.
 */
import { MAX_CLAUDE_NOTES_LENGTH } from '@core/constants';
import { ToolInputError } from './toolInput';
import type { ToolArguments } from './toolInput';
import { WHOLE_ENTRY, readParts, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';

/** The synced record of the notes: the app setting `claude_notes`. */
export const CLAUDE_NOTES_KEY = '@fit_fuel_setting_claude_notes';

/**
 * The user's notes for Claude.
 * @param context - Who is asking
 * @returns The notes, or an empty text when there are none
 */
export const loadPlanningNotes = async (context: ToolContext): Promise<string> => {
    const stored = (await readParts(context, CLAUDE_NOTES_KEY)).get(WHOLE_ENTRY);
    return typeof stored === 'string' ? stored.trim() : '';
};

/**
 * The part of the instructions that carries the notes, or nothing without notes.
 * @param notes - The user's notes
 * @returns The text to add to the instructions
 */
export const notesInstructions = (notes: string): string => (notes === ''
    ? ' The user has written no planning notes yet; if they tell you lasting preferences, offer to save them with '
        + 'update_planning_notes.'
    : ' The user wrote these planning notes in the app. Follow them whenever you plan or suggest meals; '
        + 'get_planning_notes reads the current version, update_planning_notes changes it:\n\n' + notes);

/**
 * get_planning_notes: the notes as they are now.
 * @param context - Who is asking
 * @returns The notes and how much room is left
 */
export const getPlanningNotes = async (context: ToolContext): Promise<unknown> => {
    const notes = await loadPlanningNotes(context);
    return { notes, maxLength: MAX_CLAUDE_NOTES_LENGTH };
};

/**
 * update_planning_notes: replaces the notes with the given text.
 * @param context - Who is asking
 * @param args - `notes`, the whole new text (an empty text clears them)
 * @returns The stored notes
 */
export const updatePlanningNotes = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const notes = args.notes;
    if (typeof notes !== 'string' || notes.trim().length > MAX_CLAUDE_NOTES_LENGTH) {
        throw new ToolInputError(`"notes" must be a text of at most ${MAX_CLAUDE_NOTES_LENGTH} characters.`);
    }
    await writeParts(context, CLAUDE_NOTES_KEY, new Map([[WHOLE_ENTRY, notes.trim()]]));
    return { notes: notes.trim() };
};
