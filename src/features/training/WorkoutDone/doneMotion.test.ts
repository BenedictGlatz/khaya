import { COVERED_MS, DONE_MOTION_MS, LEAVE_MS, SHOWN_MS, STILL_MS, doneFrame, letterFrame, sceneFrame } from './doneMotion';

describe('doneFrame', () => {
    it('grows out of the tick until it covers the page, and stays', () => {
        expect(doneFrame('come', 0)).toMatchObject({ circle: 0, back: 0 });
        expect(doneFrame('come', COVERED_MS).circle).toBe(1);
        expect(doneFrame('come', 1500)).toEqual(doneFrame(null, 0));
        // The arrow goes with the way back.
        expect(doneFrame('come', LEAVE_MS)).toMatchObject({ circle: 1, back: 0 });
    });

    it.each(['land', 'back'] as const)('takes everything along into the small circle (%s)', kind => {
        expect(doneFrame(kind, 0)).toMatchObject({ circle: 1, content: { opacity: 1, scale: 1 }, rays: 1 });
        expect(doneFrame(kind, DONE_MOTION_MS[kind])).toMatchObject({ circle: 0, content: { opacity: 0 }, rays: 0, back: 0 });
    });

    it('fades where it stands', () => {
        expect(doneFrame('fade', DONE_MOTION_MS.fade)).toMatchObject({ opacity: 0, circle: 1 });
    });
});

describe('sceneFrame', () => {
    it('leaps three times, lower each time, with a smaller shade in the air, and stands in the end', () => {
        expect(sceneFrame(0).leap.opacity).toBe(0);
        expect(sceneFrame(650).leap.lift).toBe(46);
        expect(sceneFrame(650).shade.scale).toBeLessThan(sceneFrame(920).shade.scale);
        expect(sceneFrame(920).leap).toMatchObject({ lift: 0, scaleY: 0.88 });
        expect(sceneFrame(1300).leap.lift).toBe(34);
        expect(sceneFrame(2480).leap.lift).toBe(24);
        expect(sceneFrame(SHOWN_MS).leap).toEqual(sceneFrame(STILL_MS).leap);
        expect(sceneFrame(STILL_MS)).toMatchObject({ leap: { opacity: 1, lift: 0, scaleX: 1, scaleY: 1 }, shade: { opacity: 1, scale: 1 }, detail: { opacity: 1, drop: 0 } });
    });
});

describe('letterFrame', () => {
    it('brings one letter after the other, all before it goes on', () => {
        expect(letterFrame(700, 0).opacity).toBeGreaterThan(letterFrame(700, 2).opacity);
        // "Geschafft!" has ten.
        expect(letterFrame(STILL_MS, 9)).toEqual({ opacity: 1, drop: 0, scale: 1, turn: 0 });
    });
});
