import React from 'react';
import { render } from '@testing-library/react-native';
import { MUSCLE_GROUPS, STRETCH_AREAS } from '@core/training';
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
});
