import { useCallback, useEffect, useState } from 'react';
import { addCaffeineIntake, loadCaffeineIntakes, loadCaffeineSettings, removeCaffeineIntake } from '@core/storage';
import { DEFAULT_CAFFEINE_SETTINGS, caffeineBedtime, caffeineDays, caffeineInBody, isCaffeineRising } from '@core/calculations';
import type { CaffeineDrink, CaffeineIntake, CaffeineSettings } from '@core/calculations';
import { CAFFEINE_REFRESH_MS } from '@core/constants';
import { useAppResume } from '@shared/useAppResume';

/** What {@link useCaffeine} hands the caffeine card. */
export interface CaffeineState {
    /** The intakes of today and the two days before, the latest first. */
    intakes: CaffeineIntake[];
    settings: Readonly<CaffeineSettings>;
    /** The moment the figures below are worked out for. */
    now: Date;
    /** The caffeine in the body now, in mg. */
    mgInBody: number;
    /** Whether that is still going up, as an intake is being absorbed. */
    rising: boolean;
    /** The earliest bedtime it suggests, or null when it is low enough already. */
    bedtime: Date | null;
    /** Reads the intakes and settings again. */
    reload: () => Promise<void>;
    /** Notes some caffeine, saved at once. */
    add: (at: Date, mg: number, drink?: CaffeineDrink) => void;
    /** Takes an intake back. */
    remove: (intake: CaffeineIntake) => void;
}

// Unique across the user's devices, which add to the same day.
const newIntakeId = (): string => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/**
 * The caffeine still in the body and the bedtime it suggests, for Start's caffeine card (#332).
 * Both are worked out again every minute and when the app comes back to the front.
 * @returns The intakes, what follows from them and how to change them
 */
export const useCaffeine = (): CaffeineState => {
    const [intakes, setIntakes] = useState<CaffeineIntake[]>([]);
    const [settings, setSettings] = useState<Readonly<CaffeineSettings>>(DEFAULT_CAFFEINE_SETTINGS);
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), CAFFEINE_REFRESH_MS);
        return () => clearInterval(timer);
    }, []);
    useAppResume(() => setNow(new Date()));

    const reload = useCallback(async (): Promise<void> => {
        const [storedIntakes, storedSettings] = await Promise.all([loadCaffeineIntakes(caffeineDays(new Date())), loadCaffeineSettings()]);
        setIntakes(storedIntakes);
        setSettings(storedSettings);
        setNow(new Date());
    }, []);

    const add = (at: Date, mg: number, drink?: CaffeineDrink): void => {
        const intake: CaffeineIntake = { id: newIntakeId(), at: at.toISOString(), mg, ...(drink ? { drink } : {}) };
        setIntakes(current => [intake, ...current].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)));
        setNow(new Date());
        void addCaffeineIntake(intake);
    };
    const remove = (intake: CaffeineIntake): void => {
        setIntakes(current => current.filter(other => other.id !== intake.id));
        void removeCaffeineIntake(intake);
    };

    const mgInBody = caffeineInBody(intakes, now, settings.halfLifeHours);
    const rising = isCaffeineRising(intakes, now, settings.halfLifeHours);
    return { intakes, settings, now, mgInBody, rising, bedtime: caffeineBedtime(intakes, now, settings), reload, add, remove };
};
