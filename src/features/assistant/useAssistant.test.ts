import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import { fetchModels, openToolbox, pickPhoto, recordSpeech, runTurn } from '@core/ai';
import type { MadeChange, Turn } from '@core/ai';
import { NO_AI_SETTINGS, clearAiConversation, loadAiConversation, loadAiSettings, onAiConversationChange, updateAiConversation } from '@core/storage';
import type * as AiConversation from '@core/storage/api/aiConversation';
import { getSyncSnapshot, takeRecords, undoChanges } from '@core/sync';
import '@i18n/i18n';
import { useAssistant } from './useAssistant';

jest.mock('@core/ai', () => ({
    ...jest.requireActual('@core/ai'),
    countTurn: jest.fn(async () => null), fetchModels: jest.fn(), openToolbox: jest.fn(), pickPhoto: jest.fn(), recordSpeech: jest.fn(), runTurn: jest.fn(),
}));
jest.mock('@core/sync', () => ({ getSyncSnapshot: jest.fn(), syncNow: jest.fn(async () => undefined), takeRecords: jest.fn(), undoChanges: jest.fn() }));
jest.mock('@core/sound', () => ({ playSound: jest.fn(), syllablesOf: () => [] }));

const WATER: MadeChange = { tool: { name: 'log_water', description: '', inputSchema: {} }, args: { add: 2 }, answer: '{}' };
const PAUSE_MS = 11 * 60 * 1000;
const turnWith = (more: Partial<Turn> = {}): Turn => ({ end: 'answered', text: 'Snap.', history: [{ role: 'user', content: 'before' }], changes: [], dollars: 0, ...more });
const settle = () => act(async () => { for (let round = 0; round < 30; round++) await Promise.resolve(); });
const start = async () => {
    const { result } = renderHook(() => useAssistant());
    await settle();
    return result;
};
const send = async (result: Awaited<ReturnType<typeof start>>, text: string) => {
    act(() => result.current.send(text));
    await settle();
};
const historyOfLastTurn = () => jest.mocked(runTurn).mock.lastCall?.[0].history;

describe('useAssistant and the conversation (#614)', () => {
    beforeEach(async () => {
        await AsyncStorage.clear();
        // The real conversation, on the mocked device.
        const real = jest.requireActual<typeof AiConversation>('@core/storage/api/aiConversation');
        jest.mocked(loadAiConversation).mockImplementation(real.loadAiConversation);
        jest.mocked(updateAiConversation).mockImplementation(real.updateAiConversation);
        jest.mocked(clearAiConversation).mockImplementation(real.clearAiConversation);
        jest.mocked(onAiConversationChange).mockImplementation(real.onAiConversationChange);
        jest.mocked(loadAiSettings).mockResolvedValue({ ...NO_AI_SETTINGS, access: { ...NO_AI_SETTINGS.access, near: { ...NO_AI_SETTINGS.access.near, key: 'k', chatModel: 'm' } } });
        jest.mocked(getSyncSnapshot).mockReturnValue({ status: 'synced' } as never);
        jest.mocked(takeRecords).mockResolvedValue(new Map() as never);
        jest.mocked(undoChanges).mockResolvedValue(true);
        jest.mocked(openToolbox).mockResolvedValue({ ok: true, value: { instructions: '', tools: [] } });
        jest.mocked(fetchModels).mockResolvedValue({ ok: true, value: [] });
        jest.mocked(runTurn).mockReset().mockResolvedValue(turnWith());
    });
    afterEach(() => jest.restoreAllMocks());

    it('says what is missing, and is ready with a key and a model', async () => {
        expect((await start()).current.missing).toBeNull();
        jest.mocked(loadAiSettings).mockResolvedValue(NO_AI_SETTINGS);
        expect((await start()).current.missing).toBe('key');
    });

    it('keeps what was said, answered and changed, and it is there after the next start', async () => {
        jest.mocked(runTurn).mockResolvedValue(turnWith({ changes: [WATER] }));
        const result = await start();
        act(() => result.current.write('Two glasses'));
        await send(result, 'Two glasses');
        expect(result.current.draft).toBe('');
        expect(result.current.turns).toMatchObject([{ said: 'Two glasses', hasPhoto: false, answer: { text: 'Snap.', isTrouble: false, isUndone: false, lines: [{ label: 'Water', value: '+2 glasses' }] } }]);
        expect((await start()).current.turns).toEqual(result.current.turns);
    });

    it('takes the last change back, also after another question', async () => {
        jest.mocked(runTurn).mockResolvedValueOnce(turnWith({ changes: [WATER] }));
        const result = await start();
        await send(result, 'Two glasses');
        const first = result.current.turns[0]?.id;
        expect(result.current.undoableTurn).toBe(first);
        await send(result, 'How many are missing?');
        expect(result.current.undoableTurn).toBe(first);
        expect(result.current.view).toMatchObject({ kind: 'answer', canUndo: false });
        act(() => result.current.undo());
        await settle();
        expect(result.current.undoableTurn).toBeNull();
        expect(result.current.turns.map(({ answer }) => answer?.isUndone)).toEqual([true, false]);
    });

    it('notes why there is no answer, but not what was never understood', async () => {
        jest.mocked(getSyncSnapshot).mockReturnValue({ status: 'offline' } as never);
        const result = await start();
        await send(result, 'Hello');
        expect(result.current.view).toMatchObject({ kind: 'trouble', trouble: 'offline', turn: result.current.turns[0]?.id });
        expect(result.current.turns[0]?.answer).toMatchObject({ isTrouble: true, text: expect.stringContaining('No net') });
        jest.mocked(recordSpeech).mockResolvedValue({ ok: false, problem: 'nothing' });
        act(() => result.current.speak());
        await act(() => new Promise(resolve => { setTimeout(resolve, 200); }));
        expect(result.current.view).toMatchObject({ kind: 'trouble', trouble: 'nothingHeard', turn: null });
        expect(result.current.turns).toHaveLength(1);
    });

    it('lets the model know only the same talk, and begins a new one after a pause', async () => {
        const result = await start();
        const now = jest.spyOn(Date, 'now');
        const at = new Date(2027, 0, 2, 12).getTime();
        now.mockReturnValue(at);
        await send(result, 'One');
        expect(historyOfLastTurn()).toEqual([]);
        await send(result, 'Two');
        expect(historyOfLastTurn()).toHaveLength(1);
        now.mockReturnValue(at + PAUSE_MS);
        await send(result, 'Three');
        expect(historyOfLastTurn()).toEqual([]);
        const [one, two, three] = result.current.turns.map(({ talk }) => talk);
        expect([one === two, two === three]).toEqual([true, false]);
    });

    it('forgets everything with the conversation, the model as well', async () => {
        jest.mocked(runTurn).mockResolvedValue(turnWith({ changes: [WATER] }));
        const result = await start();
        await send(result, 'One');
        await act(async () => { await clearAiConversation(); });
        expect(result.current).toMatchObject({ turns: [], undoableTurn: null, view: { kind: 'closed' } });
        await send(result, 'Two');
        expect(historyOfLastTurn()).toEqual([]);
        expect(result.current.turns).toHaveLength(1);
    });

    it('sends a photo along and shows it, but does not keep it', async () => {
        jest.mocked(pickPhoto).mockResolvedValue({ photo: 'data:image/jpeg;base64,AAAA' });
        const result = await start();
        act(() => result.current.takePhoto());
        await settle();
        expect(result.current.view).toMatchObject({ kind: 'typing', photo: 'data:image/jpeg;base64,AAAA' });
        await send(result, '');
        const [turn] = result.current.turns;
        expect(turn).toMatchObject({ said: '', hasPhoto: true });
        expect(result.current.photos[turn?.id ?? '']).toContain('AAAA');
        expect(await AsyncStorage.getItem('@app_ai_conversation')).not.toContain('AAAA');
    });

    it('does not open the bubble for what was read on the page, but goes on with what is going on', async () => {
        const result = await start();
        await send(result, 'One');
        expect(result.current.view.kind).toBe('answer');
        act(() => result.current.leave());
        expect(result.current.view.kind).toBe('closed');
        jest.mocked(runTurn).mockReturnValue(new Promise(() => undefined));
        await send(result, 'Two');
        act(() => result.current.leave());
        expect(result.current.view.kind).toBe('working');
    });
});
