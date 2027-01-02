import AsyncStorage from '@react-native-async-storage/async-storage';
import { AI_TURNS_KEPT } from '@core/constants';
import { clearAiConversation, loadAiConversation, onAiConversationChange, updateAiConversation } from './aiConversation';
import type { AiTurn } from './aiConversation';
import { clearAllData } from './maintenance';

jest.mock('../database', () => ({ initDatabase: jest.fn(async () => true), clearAllDataFromDB: jest.fn(async () => true) }));

const turn = (id: string, answer: AiTurn['answer'] = null): AiTurn => ({ id, at: 1, talk: 1, said: `Said ${id}`, hasPhoto: false, answer });
const ANSWER: AiTurn['answer'] = { text: 'Snap.', isTrouble: false, lines: [{ label: 'Water', value: '+2 glasses' }], isUndone: false };
const add = (...turns: AiTurn[]) => updateAiConversation(stored => [...stored, ...turns]);

describe('aiConversation (#614)', () => {
    beforeEach(() => AsyncStorage.clear());

    it('is empty at first, kept, and gone after clearing', async () => {
        expect(await loadAiConversation()).toEqual([]);
        await add(turn('a', ANSWER));
        expect(await loadAiConversation()).toEqual([turn('a', ANSWER)]);
        expect(await clearAiConversation()).toBe(true);
        expect(await loadAiConversation()).toEqual([]);
    });

    it('goes with all data', async () => {
        await add(turn('a'));
        expect(await clearAllData()).toBe(true);
        expect(await AsyncStorage.getAllKeys()).toEqual([]);
    });

    it('lies outside the keys the sync and a backup carry', async () => {
        await add(turn('a'));
        expect(await AsyncStorage.getAllKeys()).toEqual(['@app_ai_conversation']);
    });

    it('keeps the last turns only', async () => {
        await add(...Array.from({ length: AI_TURNS_KEPT + 5 }, (_, index) => turn(String(index))));
        const kept = await loadAiConversation();
        expect([kept.length, kept[0]?.id, kept.at(-1)?.id]).toEqual([AI_TURNS_KEPT, '5', String(AI_TURNS_KEPT + 4)]);
    });

    it('lets changes wait for each other, and a turn that ends late does not bring back what was deleted', async () => {
        const listener = jest.fn();
        const stop = onAiConversationChange(listener);
        const finish = (id: string) => updateAiConversation(turns => (turns.some(one => one.id === id) ? turns.map(one => (one.id === id ? { ...one, answer: ANSWER } : one)) : turns));
        await Promise.all([add(turn('a')), add(turn('b')), finish('a')]);
        expect(await loadAiConversation()).toEqual([turn('a', ANSWER), turn('b')]);
        await Promise.all([clearAiConversation(), finish('b')]);
        expect(await loadAiConversation()).toEqual([]);
        expect(listener).toHaveBeenLastCalledWith([]);
        expect(listener).toHaveBeenCalledTimes(4);
        stop();
    });

    it('survives what is unreadable', async () => {
        await AsyncStorage.setItem('@app_ai_conversation', '{broken');
        expect(await loadAiConversation()).toEqual([]);
        await AsyncStorage.setItem('@app_ai_conversation', JSON.stringify([7, { id: 'a' }, { id: 'b', at: 3, answer: { text: 'Hi', lines: [null, { label: 'X' }] } }]));
        expect(await loadAiConversation()).toEqual([{ id: 'b', at: 3, talk: 3, said: '', hasPhoto: false, answer: { text: 'Hi', isTrouble: false, lines: [{ label: 'X', value: '' }], isUndone: false } }]);
    });
});
