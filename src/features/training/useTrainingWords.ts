import { useMemo } from 'react';
import { useTranslations } from '@i18n/useTranslations';
import { countSets, doneAmounts, groupByWeight, isLibrarySport, isTimed, plannedMinutes, toMinutes, workoutMinutes } from '@core/training';
import type { BodyPart, Effort, LoadLevel, LoggedSet, Measure, Muscle, MuscleGroup, PartLoad, PlannedExercise, SetCount, SetsStatus, Workout } from '@core/training';
import strings from './training.i18n';

/** How the training pages name muscles and write sets. */
export interface TrainingWords {
    muscle: (muscle: Muscle) => string;
    group: (group: MuscleGroup | 'other') => string;
    /** A sport of the app by its translated name, one of the user's as they named it. */
    sport: (sport: string) => string;
    /** A group, or a part of the legs. */
    part: (part: BodyPart) => string;
    /** How well a muscle is trained: "Optimal". */
    status: (status: SetsStatus) => string;
    /** How strenuous: "Hard". */
    effort: (effort: Effort) => string;
    /** How much a muscle has to do: "High". */
    load: (level: LoadLevel) => string;
    /** "Endurance high", beside the sets. */
    endurance: (level: LoadLevel) => string;
    /** A body part that endurance demands; of the other leg muscles the one it is about, such as the calves. */
    loadedPart: (load: Pick<PartLoad, 'part' | 'muscle'>) => string;
    days: (count: number) => string;
    /** "22 sets + 4 drop sets"; without drop sets only the sets. */
    sets: (count: SetCount) => string;
    /** A number of weekly sets, to one decimal: "12.5". */
    setCount: (sets: number) => string;
    minutes: (minutes: number) => string;
    seconds: (seconds: number) => string;
    /** What is planned in some exercises: "22 sets · 28 min". */
    planned: (exercises: readonly PlannedExercise[]) => string;
    /** What was done in a workout: "3 rounds, 12 minutes". */
    done: (workout: Workout) => string;
    /** Sets as they were done: "80 kg × 8, 8 · 60 kg × 12", "8, 7 reps" with bodyweight, by time "6 × 3 min", "20 min · 5 km" or, held, "2 × 45 s". Both sides of a set count once. */
    loggedSets: (sets: readonly LoggedSet[], measure?: Measure) => string;
}

/**
 * The words the training pages share, in the language of the app.
 * @returns The words
 */
export const useTrainingWords = (): TrainingWords => {
    const { t, language } = useTranslations(strings);
    return useMemo(() => {
        const number = (value: number): string => value.toLocaleString(language, { maximumFractionDigits: 1 });
        const minutes = (value: number): string => t('minutes', { minutes: value.toLocaleString(language, { maximumFractionDigits: 2 }) });
        const seconds = (value: number): string => t('seconds', { seconds: value });
        const sets = ({ sets: count, drops }: SetCount): string => (drops > 0 ? `${t('sets', { count })} + ${t('drops', { count: drops })}` : t('sets', { count }));
        // Rounds of one length are put together, unless something was noted about one.
        const timedSets = (done: readonly LoggedSet[], isHeld: boolean): string => {
            const groups: { count: number; set: LoggedSet }[] = [];
            for (const set of done) {
                const last = groups[groups.length - 1];
                const isAlike = last && last.set.seconds === set.seconds && [last.set, set].every(({ km, bpm }) => km === undefined && bpm === undefined);
                if (isAlike) last.count += 1;
                else groups.push({ count: 1, set });
            }
            return groups.map(({ count, set }) => [
                `${count > 1 ? `${count} × ` : ''}${isHeld ? seconds(set.seconds ?? 0) : minutes(toMinutes(set.seconds ?? 0))}`,
                ...(set.km === undefined ? [] : [t('km', { km: set.km.toLocaleString(language, { maximumFractionDigits: 2 }) })]),
                ...(set.bpm === undefined ? [] : [t('bpm', { bpm: set.bpm })]),
            ].join(' · ')).join(', ');
        };
        return {
            minutes,
            seconds,
            sets,
            planned: exercises => {
                const count = countSets(exercises);
                const time = plannedMinutes(exercises);
                return [...(count.sets + count.drops > 0 || time === 0 ? [sets(count)] : []), ...(time > 0 ? [minutes(time)] : [])].join(' · ');
            },
            done: workout => {
                const done = doneAmounts(workout);
                // As long as it took, and at least as long as its exercises by time, which can be ticked off all at once afterwards.
                const time = Math.round(Math.max(workoutMinutes(workout), done.minutes));
                return [
                    ...(done.rounds > 0 ? [t('rounds', { count: done.rounds })] : []),
                    ...(done.sets > 0 || (time === 0 && done.rounds === 0) ? [t('sets', { count: done.sets })] : []),
                    ...(time > 0 ? [t('minutesLong', { count: time })] : []),
                ].join(', ');
            },
            sport: sport => (isLibrarySport(sport) ? t(`sport_${sport}`) : sport),
            muscle: muscle => t(`muscle_${muscle}`),
            group: group => t(`group_${group}`),
            part: part => t(`part_${part}`),
            // Only an optional part is untrained, and those are not judged.
            status: status => t(`status_${status === 'untrained' ? 'low' : status}`),
            effort: effort => t(`effort_${effort}`),
            load: level => t(`load_${level}`),
            endurance: level => t(`endurance_${level}`),
            loadedPart: ({ part, muscle }) => (part === 'otherLegs' ? t(`muscle_${muscle}`) : t(`part_${part}`)),
            days: count => t('days', { count }),
            setCount: number,
            loggedSets: (all, measure) => {
                // The right side counts only where the left one was left out.
                const done = all.filter((set, index) => set.side !== 'right' || all[index - 1]?.side !== 'left');
                if (done.some(isTimed)) return timedSets(done, measure === 'holds');
                return groupByWeight(done).map(({ kg, reps }) => {
                    const list = reps.join(', ');
                    return kg === null ? t('repsOnly', { reps: list }) : t('weightSets', { kg: kg.toLocaleString(language, { maximumFractionDigits: 2 }), reps: list });
                }).join(' · ');
            },
        };
    }, [t, language]);
};
