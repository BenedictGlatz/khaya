import React from 'react';
import { render } from '@testing-library/react-native';
import { MUSCLES, MUSCLE_GROUPS, STRETCH_AREAS } from '@core/training';
import { ThemeProvider } from '@theme/ThemeContext';
import MuscleThumb, { AREA_OF_STRETCH, GROUPS_OF_AREA, MUSCLE_AREAS } from '.';

describe('MuscleThumb', () => {
    it('sorts every group and stretch into an area', () => {
        expect(Object.values(GROUPS_OF_AREA).flat().sort()).toEqual([...MUSCLE_GROUPS].sort());
        expect(STRETCH_AREAS.every(area => MUSCLE_AREAS.includes(AREA_OF_STRETCH[area]))).toBe(true);
    });

    it('draws every area in both shapes', () => {
        MUSCLE_AREAS.forEach(area => {
            expect(render(<ThemeProvider><MuscleThumb area={area} shape="tile" /><MuscleThumb area={area} shape="row" /></ThemeProvider>).toJSON()).toBeTruthy();
        });
    });

    it('draws every muscle close up in the colour of its week, the rear shoulder from behind', () => {
        const statusOf = new Map([['shoulders', 'high'], ['quads', 'best']] as const);
        const draw = (muscle: typeof MUSCLES[number]): string => JSON.stringify(render(<ThemeProvider><MuscleThumb area="shoulders" shape="row" statusOf={statusOf} muscle={muscle} /></ThemeProvider>).toJSON())
            .replace(/stripes-\w+/g, '');
        expect(new Set(MUSCLES.map(draw)).size).toBeGreaterThan(8);
        expect(draw('rearDelts') === draw('sideDelts')).toBe(false);
        expect(draw('frontDelts') === draw('sideDelts')).toBe(true);
    });
});
