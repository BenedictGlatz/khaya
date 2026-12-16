import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { loadClaudeNotes, saveClaudeNotes } from '@core/storage';
import { CLAUDE_NOTES_SAVE_DELAY_MS } from '@core/constants';
import { ThemeProvider } from '@theme/ThemeContext';
import ClaudeNotes from './ClaudeNotes';

const renderNotes = () => render(<ThemeProvider><ClaudeNotes /></ThemeProvider>);

describe('ClaudeNotes', () => {
    beforeEach(() => {
        jest.mocked(saveClaudeNotes).mockClear();
        jest.mocked(loadClaudeNotes).mockResolvedValue('Mornings muesli');
    });
    afterEach(() => jest.useRealTimers());

    it('shows the stored notes', async () => {
        const { getByTestId } = renderNotes();
        await waitFor(() => expect(getByTestId('claude-notes').props.value).toBe('Mornings muesli'));
    });

    it('saves a moment after typing stops, and says so', async () => {
        jest.useFakeTimers();
        const { getByTestId } = renderNotes();
        await waitFor(() => expect(getByTestId('claude-notes').props.value).toBe('Mornings muesli'));
        fireEvent.changeText(getByTestId('claude-notes'), 'Mornings muesli. Dinner warm.');
        expect(getByTestId('claude-notes-state').props.children).toBe('ClaudeNotes:saving');
        expect(saveClaudeNotes).not.toHaveBeenCalled();

        await act(async () => { jest.advanceTimersByTime(CLAUDE_NOTES_SAVE_DELAY_MS); });
        expect(saveClaudeNotes).toHaveBeenCalledWith('Mornings muesli. Dinner warm.');
        await waitFor(() => expect(getByTestId('claude-notes-state').props.children).toBe('ClaudeNotes:saved'));
    });

    it('saves at once when the field is left or the page closes', async () => {
        const { getByTestId, unmount } = renderNotes();
        await waitFor(() => expect(getByTestId('claude-notes').props.value).toBe('Mornings muesli'));
        fireEvent.changeText(getByTestId('claude-notes'), 'A');
        fireEvent(getByTestId('claude-notes'), 'blur');
        await waitFor(() => expect(saveClaudeNotes).toHaveBeenCalledWith('A'));

        fireEvent.changeText(getByTestId('claude-notes'), 'AB');
        unmount();
        expect(saveClaudeNotes).toHaveBeenLastCalledWith('AB');
    });

    it('says so when saving fails', async () => {
        jest.mocked(saveClaudeNotes).mockResolvedValueOnce(false);
        const { getByTestId } = renderNotes();
        await waitFor(() => expect(getByTestId('claude-notes').props.value).toBe('Mornings muesli'));
        fireEvent.changeText(getByTestId('claude-notes'), 'X');
        fireEvent(getByTestId('claude-notes'), 'blur');
        await waitFor(() => expect(getByTestId('claude-notes-state').props.children).toBe('ClaudeNotes:saveFailed'));
    });
});
