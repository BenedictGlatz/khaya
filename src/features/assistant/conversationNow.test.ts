import type { AiTurn } from '@core/storage';
import type { AssistantView } from './assistantTypes';
import { beginsAnew, conversationNow } from './conversationNow';

const ANSWER = { text: 'Snap.', isTrouble: false, lines: [], isUndone: false };
const turn = (id: string, more: Partial<AiTurn> = {}): AiTurn => ({ id, at: new Date(2027, 0, 1, 12).getTime(), talk: 1, said: id, hasPhoto: false, answer: ANSWER, ...more });
const TURNS = [turn('a'), turn('b'), turn('c', { answer: null })];
const CLOSED: AssistantView = { kind: 'closed' };
const shown = (view: AssistantView, turns: readonly AiTurn[] = TURNS) => {
    const { past, turn: current, saying } = conversationNow(turns, view, null);
    return [past.map(({ id }) => id).join(''), current?.id ?? null, saying.kind];
};

describe('conversationNow (#614)', () => {
    it('greets where nothing was said, and asks for what is missing', () => {
        expect(shown(CLOSED, [])).toEqual(['', null, 'greeting']);
        expect(conversationNow(TURNS, CLOSED, 'model')).toMatchObject({ past: TURNS, turn: null, saying: { kind: 'setup', missing: 'model' } });
    });

    it('speaks about the last turn while nothing else happens', () => {
        expect(shown(CLOSED)).toEqual(['ab', 'c', 'answer']);
        expect(shown({ kind: 'typing' })).toEqual(['ab', 'c', 'answer']);
        expect(shown({ kind: 'trouble', trouble: 'offline', lines: [], canUndo: false, turn: 'c' })).toEqual(['ab', 'c', 'answer']);
    });

    it('speaks about the turn it works on or asks about', () => {
        expect(shown({ kind: 'working', said: 'c', turn: 'c' })).toEqual(['ab', 'c', 'working']);
        const asking: AssistantView = { kind: 'asking', tool: 'delete_dishes', question: 'Delete?', line: { label: 'Chili', value: '' }, turn: 'c' };
        expect(shown(asking)).toEqual(['ab', 'c', 'asking']);
        expect(conversationNow(TURNS, asking, null).saying).toMatchObject({ isDeleting: true });
    });

    it('leaves every turn in the past while it listens or has a word of its own', () => {
        expect(shown({ kind: 'listening' })).toEqual(['abc', null, 'listening']);
        expect(shown({ kind: 'working', said: '', turn: null })).toEqual(['abc', null, 'working']);
        expect(shown({ kind: 'trouble', trouble: 'nothingHeard', lines: [], canUndo: false, turn: null })).toEqual(['abc', null, 'remark']);
        expect(shown({ kind: 'undone', isDone: false })).toEqual(['abc', null, 'remark']);
        expect(shown({ kind: 'undone', isDone: true })).toEqual(['ab', 'c', 'answer']);
    });
});

describe('beginsAnew', () => {
    it('is where a talk or a day begins', () => {
        expect(beginsAnew(turn('a'), undefined)).toBe(true);
        expect(beginsAnew(turn('b'), turn('a'))).toBe(false);
        expect(beginsAnew(turn('b', { talk: 2 }), turn('a'))).toBe(true);
        expect(beginsAnew(turn('b', { at: new Date(2027, 0, 2, 0, 1).getTime() }), turn('a'))).toBe(true);
    });
});
