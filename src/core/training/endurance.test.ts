import { backToBack, buildCatalogue, enduranceLoads, enduranceSources, enduranceWeek, kindOfSport, planFocus, totalLoad } from '.';
import type { Exercise, PlannedExercise, StoredExercise, TrainingDay, TrainingSplit } from '.';

const OWN: StoredExercise[] = [
    { id: 'climb', name: 'Climbing', muscles: {}, sport: 'Climbing', measure: 'minutes', trains: 'both', effort: 'medium', demands: { lats: 'strong', forearms: 'strong' } },
    { id: 'padel', name: 'Padel', muscles: {}, sport: 'Padel', measure: 'minutes' },
];
const catalogue: Exercise[] = buildCatalogue(OWN, id => id, 'en');
const byId = new Map(catalogue.map(exercise => [exercise.id, exercise]));

const sets = (exerciseId: string, count: number): PlannedExercise => ({ id: `e-${exerciseId}`, exerciseId, sets: count, reps: 10, drops: 0 });
const timed = (exerciseId: string, rounds: number, minutes: number): PlannedExercise => ({ id: `e-${exerciseId}`, exerciseId, sets: rounds, reps: 0, drops: 0, seconds: minutes * 60 });
const day = (id: string, exercises: PlannedExercise[], more: Partial<TrainingDay> = {}): TrainingDay => ({ id, name: id, exercises, ...more });
const plan = (days: TrainingDay[], more: Partial<TrainingSplit> = {}): TrainingSplit => ({ id: 's', name: 'S', createdAt: '2026-01-01', days, ...more });

// Three times a week six rounds of three minutes with five breaks of one: 54 hard minutes and 15 of breaks.
const boxing = day('Boxing', [timed('heavyBag', 6, 3)], { weekdays: [1, 4, 6] });
const shoulders = day('Shoulders', [sets('lateralRaises', 5)], { weekdays: [5] });

describe('enduranceWeek', () => {
    it('is nothing for a plan with sets alone, or with stretching', () => {
        expect(enduranceWeek(plan([shoulders]), byId)).toBeNull();
        expect(enduranceWeek(plan([day('Stretch', [{ ...timed('pigeonPose', 2, 1), by: 'time' }])]), byId)).toBeNull();
    });

    it('counts hard minutes twice and the breaks once for the recommendation, and says what is missing in hard ones', () => {
        expect(enduranceWeek(plan([boxing]), byId)).toEqual({ minutes: 69, sports: ['boxing'], share: 0.82, missing: 14 });
    });

    it('says what is missing at the effort most minutes have, and is full at the recommendation', () => {
        const run = day('Run', [timed('treadmill', 1, 60)], { weekdays: [2] });
        expect(enduranceWeek(plan([run]), byId)).toEqual({ minutes: 60, sports: ['cardio'], share: 0.4, missing: 90 });
        expect(enduranceWeek(plan([{ ...run, weekdays: [2, 3, 0] }]), byId)).toMatchObject({ share: 1, missing: 0 });
        expect(enduranceWeek(plan([run, boxing]), byId)).toMatchObject({ minutes: 129, sports: ['boxing', 'cardio'], share: 1, missing: 0 });
    });

    it('counts the partner\'s rounds as easy minutes, and asks no more of the muscles for them', () => {
        const pair = { ...boxing, exercises: [{ ...timed('heavyBag', 6, 3), withPartner: true as const }] };
        // 18 minutes of one's own, 18 of the partner's and eleven changes of one.
        expect(enduranceWeek(plan([pair]), byId)).toMatchObject({ minutes: 141, share: 1, missing: 0 });
        expect(enduranceLoads(plan([pair]), byId)).toEqual(enduranceLoads(plan([boxing]), byId));
    });

    it('takes a sport of the user as endurance when it goes by minutes and nothing else was said', () => {
        expect(enduranceWeek(plan([day('Padel', [timed('padel', 1, 45)])]), byId)).toMatchObject({ minutes: 45, sports: ['Padel'] });
    });
});

describe('planFocus', () => {
    it('goes by what is in the plan', () => {
        expect(planFocus(plan([]), byId)).toBe('strength');
        expect(planFocus(plan([shoulders]), byId)).toBe('strength');
        expect(planFocus(plan([boxing]), byId)).toBe('endurance');
        expect(planFocus(plan([boxing, shoulders]), byId)).toBe('both');
        // Climbing trains both, but has no sets to show on the figure.
        expect(planFocus(plan([day('Climb', [timed('climb', 1, 60)])]), byId)).toBe('endurance');
    });
});

describe('what endurance demands of the muscles', () => {
    it('names the parts in rough steps, the most demanded first', () => {
        const loads = enduranceLoads(plan([boxing]), byId);
        expect(loads[0]).toEqual({ part: 'shoulders', muscle: 'frontDelts', level: 'high' });
        expect(loads).toContainEqual({ part: 'biceps', muscle: 'biceps', level: 'medium' });
        expect(loads).toContainEqual({ part: 'otherLegs', muscle: 'calves', level: 'medium' });
        expect(loads.map(({ part }) => part)).not.toContain('chest');
    });

    it('is light for little of it', () => {
        expect(enduranceLoads(plan([day('Run', [timed('treadmill', 1, 20)])]), byId)[0]).toEqual({ part: 'otherLegs', muscle: 'calves', level: 'light' });
    });

    it('knows nothing of a sport without muscles', () => {
        expect(enduranceLoads(plan([day('Padel', [timed('padel', 1, 90)])]), byId)).toEqual([]);
    });

    it('lists two sports on one muscle apart, with their exercises', () => {
        const week = plan([{ ...boxing, exercises: [timed('heavyBag', 6, 3), timed('shadowBoxing', 2, 3)] }, day('Run', [timed('treadmill', 1, 30)])]);
        expect(enduranceSources(week, 'calves', byId)).toEqual([
            { sport: 'boxing', effort: 'hard', names: ['heavyBag', 'shadowBoxing'], minutes: 90 },
            { sport: 'cardio', effort: 'medium', names: ['treadmill'], minutes: 30 },
        ]);
        expect(enduranceSources(week, 'chest', byId)).toEqual([]);
    });

    it('adds sets and endurance up, and stretching to nothing', () => {
        expect(totalLoad(plan([shoulders]), 'sideDelts', byId)).toBe('medium');
        expect(totalLoad(plan([shoulders, boxing]), 'sideDelts', byId)).toBe('high');
        expect(totalLoad(plan([day('Stretch', [sets('catCow', 3)])]), 'lats', byId)).toBeNull();
    });
});

describe('kindOfSport', () => {
    it('takes over what the sport\'s other exercises have', () => {
        expect(kindOfSport(catalogue, 'Climbing', 'minutes')).toEqual({ trains: 'both', effort: 'medium' });
        expect(kindOfSport(catalogue, 'Swimming', 'minutes')).toEqual({ trains: 'endurance', effort: 'medium' });
        expect(kindOfSport(catalogue, 'boxing', 'rounds')).toEqual({ trains: 'endurance', effort: 'hard' });
    });
});

describe('backToBack', () => {
    it('finds boxing on Thursday before shoulders on Friday', () => {
        const [found, ...others] = backToBack(plan([boxing, shoulders]), byId);
        expect(found).toMatchObject({ key: 'Boxing>Shoulders', weekday: 4, part: 'shoulders' });
        // Friday's shoulders come before Saturday's boxing too.
        expect(others.map(({ key, weekday }) => [key, weekday])).toEqual([['Shoulders>Boxing', 5]]);
    });

    it('goes from Saturday on to Sunday and from Sunday on to Monday', () => {
        const weekdays = (first: number, second: number) => backToBack(plan([{ ...boxing, weekdays: [first] }, { ...shoulders, weekdays: [second] }]), byId).map(({ weekday }) => weekday);
        expect(weekdays(6, 0)).toEqual([6]);
        expect(weekdays(0, 1)).toEqual([0]);
        expect(weekdays(1, 3)).toEqual([]);
    });

    it('says nothing about sets alone, or about little', () => {
        expect(backToBack(plan([{ ...shoulders, id: 'A', weekdays: [1] }, { ...shoulders, id: 'B', weekdays: [2] }]), byId)).toEqual([]);
        expect(backToBack(plan([{ ...boxing, exercises: [timed('heavyBag', 1, 3)], weekdays: [4] }, shoulders]), byId)).toEqual([]);
    });

    it('goes by the rest days in a rhythm, and starts over after the last day', () => {
        const rhythm = (rests: [number, number]) => backToBack(plan([{ ...boxing, restAfter: rests[0] }, { ...shoulders, restAfter: rests[1] }], { rhythm: true }), byId).map(({ key }) => key);
        expect(rhythm([0, 1])).toEqual(['Boxing>Shoulders']);
        expect(rhythm([1, 0])).toEqual(['Shoulders>Boxing']);
        expect(rhythm([1, 1])).toEqual([]);
    });
});
