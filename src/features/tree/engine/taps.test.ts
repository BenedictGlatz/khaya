import { isSteady } from './taps';

it('takes a finger that stays where it is for a tap, and a moving one for a swipe or scrolling (#618)', () => {
    expect(isSteady({ x: 100, y: 100 }, { x: 100, y: 100 })).toBe(true);
    expect(isSteady({ x: 100, y: 100 }, { x: 106, y: 92 })).toBe(true);
    expect(isSteady({ x: 100, y: 100 }, { x: 140, y: 100 })).toBe(false);
    expect(isSteady({ x: 100, y: 100 }, { x: 100, y: 70 })).toBe(false);
});

it('takes a press without a place, as with a key, for a tap', () => {
    expect(isSteady(null, { x: 0, y: 0 })).toBe(true);
});
