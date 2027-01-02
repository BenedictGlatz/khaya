// What the page with the conversation shows at its end (#614): what the chameleon says right now, and to which words of
// the user. Everything before it is past.
import type { AiTurn, AiTurnAnswer } from '@core/storage';
import { toLocalISODate } from '@core/utils/dates';
import type { AssistantView, Missing, Trouble } from './assistantTypes';
import { isDeleting } from './toolText';
import type { ToolLine } from './toolText';

/** What the chameleon says at the end of the page. */
export type Saying =
    /** Nothing was said yet. */
    | { kind: 'greeting' }
    | { kind: 'setup'; missing: Missing }
    | { kind: 'listening' }
    | { kind: 'working' }
    | { kind: 'asking'; question: string; line: ToolLine; isDeleting: boolean }
    /** Something that belongs to no turn: nothing was understood, or the changes cannot be taken back any more. */
    | { kind: 'remark'; says: Trouble | 'notUndone' }
    /** Null when the app was closed before there was an answer. */
    | { kind: 'answer'; answer: AiTurnAnswer | null };

/** The conversation, parted into what is past and what is said now. */
export interface ConversationNow {
    past: readonly AiTurn[];
    /** The turn the chameleon speaks about, or null for none. */
    turn: AiTurn | null;
    saying: Saying;
}

/**
 * Parts the conversation.
 * @param turns - All turns, the oldest first
 * @param view - What happens right now
 * @param missing - What is not set up yet
 * @returns See {@link ConversationNow}
 */
export const conversationNow = (turns: readonly AiTurn[], view: AssistantView, missing: Missing | null): ConversationNow => {
    const about = (id: string | null, saying: Saying): ConversationNow => ({
        past: turns.filter(turn => turn.id !== id),
        turn: turns.find(turn => turn.id === id) ?? null,
        saying,
    });
    if (missing) return about(null, { kind: 'setup', missing });
    if (view.kind === 'listening') return about(null, { kind: 'listening' });
    if (view.kind === 'working') return about(view.turn, { kind: 'working' });
    if (view.kind === 'asking') return about(view.turn, { kind: 'asking', question: view.question, line: view.line, isDeleting: isDeleting(view.tool) });
    if (view.kind === 'trouble' && view.turn === null) return about(null, { kind: 'remark', says: view.trouble });
    if (view.kind === 'undone' && !view.isDone) return about(null, { kind: 'remark', says: 'notUndone' });
    const last = turns.at(-1);
    return last ? about(last.id, { kind: 'answer', answer: last.answer }) : about(null, { kind: 'greeting' });
};

/**
 * Whether the day and time stand above a turn: where a new talk begins, of which the model knows nothing before, and
 * where a new day does.
 * @param turn - The turn
 * @param before - The turn before it, if there is one
 * @returns True if so
 */
export const beginsAnew = (turn: AiTurn, before: AiTurn | undefined): boolean =>
    !before || before.talk !== turn.talk || toLocalISODate(new Date(before.at)) !== toLocalISODate(new Date(turn.at));
