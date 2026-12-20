import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import type { TrackerChangeNote, TrackerSuggestion } from '@core/calculations';
import SmartTargetNote from './SmartTargetNote';

const CHANGE: TrackerSuggestion = {
    kind: 'change',
    kcalChange: -150,
    adjustment: { phase: 'cut', kcal: -150, changedOn: '2026-12-20' },
    actualKgPerWeek: -0.2,
    expectedKgPerWeek: -0.4,
};

const renderNote = (suggestion: TrackerSuggestion, unseenChange: TrackerChangeNote | null = null) => {
    const handlers = { onAccept: jest.fn(), onDismiss: jest.fn(), onSeen: jest.fn() };
    const view = render(
        <ThemeProvider>
            <SmartTargetNote suggestion={suggestion} unseenChange={unseenChange} {...handlers} />
        </ThemeProvider>,
    );
    return { ...view, ...handlers };
};

describe('SmartTargetNote', () => {
    it('shows nothing when the tracker has nothing to say', () => {
        expect(renderNote({ kind: 'none' }).queryByTestId('smart-target-note')).toBeNull();
    });

    it('asks to change the target, with the reason, and takes or turns it down (#316)', () => {
        const { getByTestId, onAccept, onDismiss } = renderNote(CHANGE);
        expect(getByTestId('smart-target-note')).toHaveTextContent(/SmartTargetNote:pace/);
        expect(getByTestId('smart-target-note')).toHaveTextContent(/SmartTargetNote:lowerQuestion/);
        fireEvent.press(getByTestId('smart-target-apply'));
        expect(onAccept).toHaveBeenCalled();
        fireEvent.press(getByTestId('smart-target-dismiss'));
        expect(onDismiss).toHaveBeenCalled();
    });

    it('tells about a change it made by itself until it is read', () => {
        const { getByTestId, queryByTestId, onSeen } = renderNote(
            { kind: 'none' },
            { kcalChange: 110, actualKgPerWeek: 0.1, expectedKgPerWeek: 0.2 },
        );
        expect(getByTestId('smart-target-note')).toHaveTextContent(/SmartTargetNote:raised/);
        expect(queryByTestId('smart-target-apply')).toBeNull();
        fireEvent.press(getByTestId('smart-target-seen'));
        expect(onSeen).toHaveBeenCalled();
    });

    it('explains why it waits after a stressful week', () => {
        const { getByTestId, onDismiss } = renderNote({ kind: 'stress', actualKgPerWeek: 0.1, expectedKgPerWeek: -0.4 });
        expect(getByTestId('smart-target-note')).toHaveTextContent(/SmartTargetNote:stress/);
        fireEvent.press(getByTestId('smart-target-stress-seen'));
        expect(onDismiss).toHaveBeenCalled();
    });
});
