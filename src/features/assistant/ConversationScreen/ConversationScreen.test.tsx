import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { clearAiConversation } from '@core/storage';
import type { AiTurn } from '@core/storage';
import { confirmAlert } from '@core/utils/confirmAlert';
import { useAssistantContext } from '@features/assistant/AssistantProvider';
import type { Assistant } from '@features/assistant/assistantTypes';
import type { RootScreenProps } from '@navigation/types';
import { ThemeProvider } from '@theme/ThemeContext';
import ConversationScreen from './ConversationScreen';

jest.mock('@core/utils/confirmAlert', () => ({ confirmAlert: jest.fn() }));
jest.mock('@features/assistant/AssistantProvider', () => ({ useAssistantContext: jest.fn() }));

const navigation = { goBack: jest.fn(), navigate: jest.fn() };
const actions = {
    write: jest.fn(), hide: jest.fn(), speak: jest.fn(), type: jest.fn(), takePhoto: jest.fn(), dropPhoto: jest.fn(), send: jest.fn(),
    decide: jest.fn(), undo: jest.fn(), close: jest.fn(), leave: jest.fn(),
};
const turn = (id: string, more: Partial<AiTurn> = {}): AiTurn => ({
    id, at: new Date(2027, 0, 1, 7, 12).getTime(), talk: 1, said: `Said ${id}`, hasPhoto: false,
    answer: { text: `Answer ${id}`, isTrouble: false, isUndone: false, lines: [{ label: 'Water', value: '+2' }] }, ...more,
});
const show = (state: Partial<Assistant> = {}) => {
    jest.mocked(useAssistantContext).mockReturnValue({ view: { kind: 'closed' }, isHidden: false, missing: null, turns: [], photos: {}, undoableTurn: null, draft: '', ...actions, ...state });
    return render(<ThemeProvider><ConversationScreen {...({ navigation } as unknown as RootScreenProps<'Conversation'>)} /></ThemeProvider>);
};

describe('ConversationScreen (#614)', () => {
    beforeEach(() => jest.clearAllMocks());

    it('offers examples while nothing was said, which go into the field and not straight to the AI', () => {
        show();
        expect(screen.queryByTestId('conversation-delete')).toBeNull();
        fireEvent.press(screen.getByTestId('conversation-exampleLog'));
        expect(actions.write).toHaveBeenCalledWith('ConversationScreen:exampleLog');
        expect(actions.send).not.toHaveBeenCalled();
    });

    it('shows every turn, and undo where the change can still be taken back', () => {
        show({ turns: [turn('a'), turn('b')], undoableTurn: 'a' });
        const past = within(screen.getByTestId('past-turn'));
        expect(past.getByText('Said a')).toBeTruthy();
        fireEvent.press(past.getByTestId('past-undo'));
        expect(actions.undo).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId('conversation-says')).toHaveTextContent('Answer b');
        expect(screen.queryByTestId('conversation-undo')).toBeNull();
    });

    it('shows a photo while there is one, and only that there was one afterwards', () => {
        const { unmount } = show({ turns: [turn('a', { hasPhoto: true })], photos: { a: 'data:x' } });
        expect(screen.getByTestId('said-photo')).toBeTruthy();
        unmount();
        show({ turns: [turn('a', { hasPhoto: true })] });
        expect(screen.queryByTestId('said-photo')).toBeNull();
        expect(screen.getByText('SaidWords:photo')).toBeTruthy();
    });

    it('asks before something is deleted', () => {
        show({ turns: [turn('a', { answer: null })], view: { kind: 'asking', tool: 'delete_dishes', question: 'Delete for good?', line: { label: 'Chili', value: '' }, turn: 'a' } });
        expect(screen.getByTestId('conversation-says')).toHaveTextContent('Delete for good?');
        fireEvent.press(screen.getByTestId('conversation-chameleon'));
        expect(actions.speak).not.toHaveBeenCalled();
        fireEvent.press(screen.getByTestId('conversation-yes'));
        expect(actions.decide).toHaveBeenCalledWith(true);
    });

    it('speaks, sends, and stops what is going on', () => {
        const { unmount } = show();
        fireEvent.press(screen.getByTestId('message-speak'));
        expect(actions.speak).toHaveBeenCalledTimes(1);
        unmount();
        const written = show({ draft: 'Hello' });
        fireEvent.press(screen.getByTestId('message-send'));
        expect(actions.send).toHaveBeenCalledWith('Hello');
        written.unmount();
        show({ draft: 'Hello', view: { kind: 'listening' } });
        expect(screen.queryByTestId('message-send')).toBeNull();
        fireEvent.press(screen.getByTestId('message-stop'));
        expect(actions.close).toHaveBeenCalledTimes(1);
    });

    it('leads to the settings without a key, and when the provider does not know it any more', () => {
        const { unmount } = show({ missing: 'key' });
        expect(screen.queryByTestId('message-field')).toBeNull();
        fireEvent.press(screen.getByTestId('conversation-set-up'));
        expect(navigation.navigate).toHaveBeenCalledWith('Settings', { page: 'ai' }, { pop: true });
        unmount();
        show({ turns: [turn('a')], view: { kind: 'trouble', trouble: 'key', lines: [], canUndo: false, turn: 'a' } });
        expect(screen.getByTestId('conversation-set-up')).toBeTruthy();
        expect(screen.getByTestId('message-field')).toBeTruthy();
    });

    it('deletes the conversation after asking', () => {
        show({ turns: [turn('a')] });
        fireEvent.press(screen.getByTestId('conversation-delete'));
        expect(clearAiConversation).not.toHaveBeenCalled();
        jest.mocked(confirmAlert).mock.lastCall?.[2]();
        expect(clearAiConversation).toHaveBeenCalledTimes(1);
    });

    it('unfolds a long list of changes', () => {
        const lines = Array.from({ length: 8 }, (_, index) => ({ label: `Line ${index}`, value: '' }));
        show({ turns: [turn('a', { answer: { text: 'Done', isTrouble: false, isUndone: false, lines } })] });
        expect(screen.queryByText('Line 7')).toBeNull();
        fireEvent.press(screen.getByTestId('tool-lines-more'));
        expect(screen.getByText('Line 7')).toBeTruthy();
    });
});
