/**
 * @jest-environment node
 */
// The user's planning notes for Claude (#233).
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import { MAX_CLAUDE_NOTES_LENGTH } from '@core/constants';
import { CLAUDE_NOTES_KEY, getPlanningNotes, notesInstructions, updatePlanningNotes } from './notesTools';
import { ToolInputError } from './toolInput';
import { WHOLE_ENTRY, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
let context: ToolContext;

beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => 1_800_000_000_000 };
});

describe('planning notes', () => {
    it('reads the notes the app saved, and none before', async () => {
        expect(await getPlanningNotes(context)).toEqual({ notes: '', maxLength: MAX_CLAUDE_NOTES_LENGTH });
        // The app stores a setting as its JSON text.
        await pushRecords(context.db, ME, [{ key: CLAUDE_NOTES_KEY, part: WHOLE_ENTRY, value: JSON.stringify(' Muesli in the morning \n'), updatedAt: 1 }]);
        expect(await getPlanningNotes(context)).toEqual({ notes: 'Muesli in the morning', maxLength: MAX_CLAUDE_NOTES_LENGTH });
    });

    it('replaces the notes the way the app stores them, and refuses too long a text', async () => {
        expect(await updatePlanningNotes(context, { notes: 'Dinner warm. ' })).toEqual({ notes: 'Dinner warm.' });
        expect((await readParts(context, CLAUDE_NOTES_KEY)).get(WHOLE_ENTRY)).toBe('Dinner warm.');
        await expect(updatePlanningNotes(context, { notes: 'x'.repeat(MAX_CLAUDE_NOTES_LENGTH + 1) })).rejects.toThrow(ToolInputError);
        await expect(updatePlanningNotes(context, {})).rejects.toThrow(ToolInputError);
    });

    it('adds the notes to the instructions, or invites to save some', () => {
        expect(notesInstructions('Dinner warm.')).toMatch(/Follow them[\s\S]*\n\nDinner warm\.$/);
        expect(notesInstructions('')).toContain('update_planning_notes');
    });
});
