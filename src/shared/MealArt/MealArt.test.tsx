import React from 'react';
import { render } from '@testing-library/react-native';
import MealArt, { mealArtKindOf } from './MealArt';

describe('mealArtKindOf', () => {
    it('gives each main meal its own picture and every snack the apple', () => {
        expect(mealArtKindOf('breakfast')).toBe('breakfast');
        expect(mealArtKindOf('lunch')).toBe('lunch');
        expect(mealArtKindOf('dinner')).toBe('dinner');
        expect(mealArtKindOf('snack1')).toBe('snack');
        expect(mealArtKindOf('snack4')).toBe('snack');
    });
});

describe('MealArt', () => {
    it('draws every picture', () => {
        for (const kind of ['breakfast', 'lunch', 'dinner', 'snack'] as const) {
            expect(() => render(<MealArt kind={kind} size={44} />)).not.toThrow();
        }
    });
});

it('gives the supplements a drawing of their own (#455)', () => {
    expect(mealArtKindOf('supplements')).toBe('supplements');
});
