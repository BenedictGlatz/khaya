import { useState } from 'react';
import type { PlannedExercise, TrainingDay } from '@core/training';
import { useAutoSave } from '@shared/useAutoSave';

/**
 * The exercises of the training in the sheet while they are changed. Shown at once and stored a moment later, so that − and +
 * can be tapped quickly.
 * @param day - The training as stored, or null without one
 * @param isOpen - Whether the sheet is open; each time it opens it starts from what is stored
 * @param onSave - Stores the exercises of a training
 * @returns The exercises and what changes them
 */
export const useDayDraft = (
    day: TrainingDay | null, isOpen: boolean, onSave: (dayId: string, exercises: PlannedExercise[]) => unknown,
): [readonly PlannedExercise[], (exercises: PlannedExercise[]) => void] => {
    const subject = isOpen ? day?.id ?? null : null;
    const [draft, setDraft] = useState<{ subject: string | null; exercises: PlannedExercise[] }>({ subject: null, exercises: [] });
    // While the sheet slides away it keeps showing what was last in it.
    if (draft.subject !== subject) setDraft({ subject, exercises: subject === null ? draft.exercises : day?.exercises ?? [] });
    useAutoSave(subject, subject === null ? null : draft.exercises, exercises => (subject === null ? undefined : onSave(subject, exercises)));
    return [draft.exercises, exercises => setDraft({ subject, exercises })];
};
