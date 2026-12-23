import { useCallback, useState } from 'react';
import { deleteWeightEntry, loadWeightHistory, saveWeightEntry } from '@core/storage';
import type { BodyFatSource, ISODate, WeightEntry, WeightHistory, WeightSource } from '@core/storage/types';
import { createLogger } from '@core/logger';
import { importHealthWeights } from '@core/healthImport';
import { playSound } from '@core/sound';
import { toLocalISODate } from '@core/utils/dates';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { latestEntry } from '@features/dashboard/weightChartData';
import { INVALID_BODY_FAT, bodyFatToSave, parseWeight } from '@features/dashboard/weightEntry';
import { groupWeighInsByMonth } from '@features/dashboard/weighInList';
import type { WeighInMonth } from '@features/dashboard/weighInList';

const logger = createLogger('useWeightLog');

/** A weigh-in being corrected: where it was, and what it becomes. */
export interface WeighInDraft {
    /** The weigh-in as stored; it is moved when `date` differs from its day. */
    original: WeightEntry;
    date: ISODate;
    weightText: string;
    source: WeightSource;
    /** The body fat in % as typed (#319); empty for none. */
    bodyFatText: string;
    /** Where a changed body fat came from: typed in, or the calculator's tape or caliper. */
    bodyFatSource: BodyFatSource;
}

/** What {@link useWeightLog} hands the weight page. */
export interface WeightLogState {
    /** The weigh-ins by month, newest first. */
    months: WeighInMonth[];
    count: number;
    /** The latest weigh-in, or null when there is none. */
    lastEntry: { date: ISODate; weight: number } | null;
    /** The weight saved for today, or null. */
    todayWeight: number | null;
    /** Stores a new weigh-in, typed in, and reloads. */
    add: (date: ISODate, weight: number) => Promise<void>;
    /** Loads again, with the weigh-ins Apple Health sent meanwhile. */
    refresh: () => Promise<void>;
    /** Deletes a weigh-in and reloads. */
    remove: (date: ISODate) => Promise<void>;
    /** The weigh-in being corrected, or null. */
    draft: WeighInDraft | null;
    /** Whether the draft's weight is not a weight; shown once Save was tried. */
    invalidWeight: boolean;
    /** Whether the draft's body fat is neither empty nor a body fat; shown once Save was tried. */
    invalidBodyFat: boolean;
    startEdit: (entry: WeightEntry) => void;
    setDraftDate: (date: ISODate) => void;
    setDraftWeight: (text: string) => void;
    setDraftBodyFat: (text: string) => void;
    /** Fills in the body fat the calculator worked out. */
    setDraftMeasuredBodyFat: (percent: number, source: BodyFatSource) => void;
    cancelEdit: () => void;
    /** Saves the draft, moving it when its day changed; false when its weight is not one. */
    saveEdit: () => Promise<boolean>;
}

/**
 * The weigh-ins behind the weight page (#259), loaded with those Apple Health
 * sent, and the actions to add, correct and delete one.
 * @returns The list, the draft being corrected and the actions
 */
export const useWeightLog = (): WeightLogState => {
    const [history, setHistory] = useState<WeightHistory>({});
    const [draft, setDraft] = useState<WeighInDraft | null>(null);
    const [invalidWeight, setInvalidWeight] = useState(false);
    const [invalidBodyFat, setInvalidBodyFat] = useState(false);

    const reload = useCallback(async (): Promise<void> => {
        try {
            await importHealthWeights();
            setHistory(await loadWeightHistory());
        } catch (error) {
            logger.error('Failed to load the weight history:', error);
        }
    }, []);

    useLoadWhenShown(
        useCallback(() => {
            void reload();
        }, [reload]),
    );

    const add = async (date: ISODate, weight: number): Promise<void> => {
        if (await saveWeightEntry(date, weight)) await reload();
    };

    const remove = async (date: ISODate): Promise<void> => {
        if (await deleteWeightEntry(date)) await reload();
    };

    const startEdit = (entry: WeightEntry): void => {
        setInvalidWeight(false);
        setInvalidBodyFat(false);
        setDraft({
            original: entry,
            date: entry.date,
            weightText: String(entry.weight),
            source: entry.source ?? 'manual',
            bodyFatText: entry.bodyFat ? String(entry.bodyFat.percent) : '',
            bodyFatSource: 'manual',
        });
    };

    const saveEdit = async (): Promise<boolean> => {
        if (!draft) return false;
        const weight = parseWeight(draft.weightText);
        const bodyFat = bodyFatToSave(draft.bodyFatText, draft.original.bodyFat, draft.bodyFatSource);
        setInvalidWeight(weight === null);
        setInvalidBodyFat(bodyFat === INVALID_BODY_FAT);
        if (weight === null || bodyFat === INVALID_BODY_FAT) return false;
        playSound('weigh-in');
        // A corrected weigh-in keeps where it came from; moved to another day, the old day is cleared.
        const saved = await saveWeightEntry(draft.date, weight, draft.source, bodyFat);
        if (saved && draft.date !== draft.original.date) await deleteWeightEntry(draft.original.date);
        setDraft(null);
        await reload();
        return true;
    };

    const months = groupWeighInsByMonth(history);
    return {
        months,
        count: Object.keys(history).length,
        lastEntry: latestEntry(history),
        todayWeight: history[toLocalISODate(new Date())]?.weight ?? null,
        add,
        refresh: reload,
        remove,
        draft,
        invalidWeight,
        invalidBodyFat,
        startEdit,
        setDraftDate: date => setDraft(current => (current ? { ...current, date } : current)),
        setDraftWeight: text => setDraft(current => (current ? { ...current, weightText: text } : current)),
        // Typing over a calculated value makes it a typed one.
        setDraftBodyFat: text => setDraft(current => (current ? { ...current, bodyFatText: text, bodyFatSource: 'manual' } : current)),
        setDraftMeasuredBodyFat: (percent, source) =>
            setDraft(current => (current ? { ...current, bodyFatText: String(percent), bodyFatSource: source } : current)),
        cancelEdit: () => setDraft(null),
        saveEdit,
    };
};
