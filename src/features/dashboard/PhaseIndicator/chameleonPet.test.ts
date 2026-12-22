import { NOT_PETTED, isPetting, petPose, startPetting, stepPet, stopPetting } from './chameleonPet';
import type { PetState } from './chameleonPet';

const FRAME_MS = 16;
const pass = (start: PetState, milliseconds: number, each?: (state: PetState) => void): PetState => {
    let state = start;
    for (let passed = 0; passed < milliseconds; passed += FRAME_MS) {
        state = stepPet(state, FRAME_MS);
        each?.(state);
    }
    return state;
};

describe('chameleonPet', () => {
    it('stands still untouched, and does not change', () => {
        expect(isPetting(NOT_PETTED)).toBe(false);
        expect(stepPet(NOT_PETTED, FRAME_MS)).toBe(NOT_PETTED);
        expect(petPose(NOT_PETTED)).toMatchObject({ bodyTransform: 'matrix(1.0000 0 0.0000 1.0000 0 0)', hearts: [] });
    });

    it('enjoys even a short tap: happy with a heart, and still again after a while', () => {
        const tapped = pass(stopPetting(pass(startPetting(NOT_PETTED), 48)), 400);
        expect(tapped.joy).toBeGreaterThan(0.9);
        expect(tapped.hearts.length).toBeGreaterThan(0);
        const later = pass(tapped, 4000);
        expect(isPetting(later)).toBe(false);
        expect(later.hearts).toHaveLength(0);
    });

    it('goes on for as long as the finger stays, with never more than four hearts', () => {
        const held = pass(startPetting(NOT_PETTED), 8000, (state) => expect(state.hearts.length).toBeLessThanOrEqual(4));
        expect(held.joy).toBeGreaterThan(0.9);
        expect(held.heartCount).toBeGreaterThan(10);
    });

    it('lets the hearts rise and fade', () => {
        const [heart] = pass(startPetting(NOT_PETTED), 200).hearts;
        const at = (age: number) => petPose({ ...NOT_PETTED, hearts: [{ ...(heart ?? { id: 0, x: 0, size: 1 }), age }] }).hearts[0];
        const height = (age: number): number => Number(at(age)?.transform.match(/translate\(\S+ (\S+)\)/)?.[1]);
        expect(height(1)).toBeLessThan(height(0.2));
        expect(at(1.2)?.opacity).toBeLessThan(at(0.5)?.opacity ?? 0);
    });
});
