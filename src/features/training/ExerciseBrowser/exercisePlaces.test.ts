import { EXERCISE_LIBRARY, buildCatalogue } from '@core/training';
import type { Exercise } from '@core/training';
import { needsOf, otherPlaces, placeOf, sectionsOf, sportOfPlace } from './exercisePlaces';
import type { BodyPart, SetsStatus } from '@core/training';
import { isFromBehind } from '../MuscleThumb';

const catalogue = buildCatalogue([
    { id: 'own-1', name: 'Wall', muscles: {}, sport: 'Climbing' },
    { id: 'own-2', name: 'Neck', muscles: {}, sport: 'stretching' },
], id => id, 'en');
const behind = (place: string): Exercise[] => catalogue.filter(exercise => placeOf(exercise) === place);

describe('exercisePlaces', () => {
    it('finds every exercise behind exactly one tile', () => {
        const places = [...(['chest', 'back', 'shoulders', 'arms', 'legs', 'abs'] as const), ...otherPlaces(catalogue, 'en')];
        expect(places.slice(6)).toEqual(['sport:cardio', 'sport:boxing', 'sport:stretching', 'sport:Climbing', 'other']);
        expect(places.reduce((sum, place) => sum + behind(place).length, 0)).toBe(EXERCISE_LIBRARY.length + 2);
    });

    it('names the sport behind a tile', () => {
        expect(sportOfPlace('arms')).toBe('strength');
        expect(sportOfPlace('sport:Climbing')).toBe('Climbing');
    });

    it('sorts strength exercises by muscle and stretches by area, those without one last', () => {
        expect(sectionsOf(behind('back')).map(section => section.key)).toEqual(['traps', 'lats', 'lowerBack']);
        expect(sectionsOf(behind('sport:stretching')).map(section => [section.key, section.exercises.length])).toEqual([['hips', 3], ['legs', 3], ['back', 2], ['chestShoulders', 2], ['arms', 2], ['more', 1]]);
        expect(sectionsOf(behind('sport:cardio')).map(section => section.key)).toEqual(['all']);
        expect(sectionsOf(behind('other')).map(section => section.key)).toEqual(['all']);
    });
});

describe('needsOf', () => {
    const statusOf = new Map<BodyPart, SetsStatus>([['glutes', 'low'], ['quads', 'trained'], ['hamstrings', 'best'], ['otherLegs', 'untrained'], ['chest', 'high'], ['triceps', 'trained'], ['biceps', 'best']]);

    it('lists the parts of an area that need sets, too few first, and never the optional ones', () => {
        expect(needsOf('legs', statusOf)).toEqual(['glutes', 'quads']);
        expect(needsOf('arms', statusOf)).toEqual(['triceps']);
        expect(needsOf('chest', statusOf)).toEqual([]);
    });

    it('is seen from behind where the first of them is there', () => {
        expect(isFromBehind('legs', ['glutes', 'quads'])).toBe(true);
        expect(isFromBehind('legs', ['quads', 'glutes'])).toBe(false);
        expect(isFromBehind('arms', ['triceps'])).toBe(true);
        expect(isFromBehind('chest', ['chest'])).toBe(false);
    });
});
