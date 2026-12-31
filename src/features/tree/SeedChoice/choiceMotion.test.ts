import { ARRIVE_MS, FALL_MS, OPEN_MS, SHAKE_MS, arriveWay, between, breath, groundAway, sackHigh, sackSlump, sackTurn, sackWay, sackWide, seedFall, seedJump, skyComes } from './choiceMotion';

describe('the sack', () => {
    it('begins and ends upright, unstretched and in its place', () => {
        for (const time of [0, OPEN_MS]) {
            expect(sackTurn(time)).toBeCloseTo(0);
            expect(sackWide(time)).toBeCloseTo(1);
            expect(sackHigh(time)).toBeCloseTo(1);
        }
        expect([sackWay(0), sackWay(OPEN_MS)]).toEqual([0, 1]);
    });

    it('is lifted by each seed, then slumps and springs once', () => {
        expect(sackSlump(SHAKE_MS)).toBeCloseTo(0);
        for (const middle of [360, 560, 760 - 5]) expect(sackSlump(SHAKE_MS + middle)).toBeLessThan(0);
        const later = Array.from({ length: 100 }, (_, step) => sackSlump(SHAKE_MS + 770 + step * 13));
        expect(Math.max(...later)).toBeGreaterThan(1.02);
        expect(sackSlump(OPEN_MS)).toBe(1);
    });
});

describe('the seeds', () => {
    it.each([0, 1, 2])('seed %i jumps from the sack to its place', (index) => {
        const jump = seedJump(index, 40, -200, 700);
        const [leaves, lands] = jump.span;
        expect([jump.x(leaves), jump.y(leaves), jump.size(leaves), jump.opacity(leaves)]).toEqual([40, -200, 0.25, 0]);
        expect(jump.x(lands)).toBeCloseTo(0);
        expect(jump.y(lands)).toBeCloseTo(0);
        expect([jump.size(lands), jump.turn(lands), jump.opacity(lands)].map(Math.abs)).toEqual([1, 0, 1]);
        // In an arc: on its way it is higher than the sack's opening.
        expect(Math.min(...Array.from({ length: 50 }, (_, step) => jump.y(leaves + step * 16)))).toBeLessThan(-200);
    });

    it('arrives in its world and falls into the ground exactly', () => {
        expect([arriveWay(0), arriveWay(ARRIVE_MS)]).toEqual([0, 1]);
        const fall = seedFall({ x: 5, y: 300, size: 1.4 }, -120);
        expect([fall.x(0), fall.y(0), fall.wide(0), fall.high(0)]).toEqual([5, 300, 1.4, 1.4]);
        expect(fall.y(FALL_MS / 2)).toBeCloseTo(-120);
        expect([fall.x(FALL_MS), fall.y(FALL_MS), fall.wide(FALL_MS), fall.high(FALL_MS)]).toEqual([0, 0, 1, 1]);
        expect([skyComes(0), skyComes(FALL_MS), groundAway(0), groundAway(FALL_MS)]).toEqual([0, 1, 1, 0]);
    });
});

it('breathes between full and weaker light', () => {
    expect([breath(0), breath(0.5), breath(1), breath(1.5)]).toEqual([1, 0.6, 1, 0.6]);
    expect(between([[0, 0], [1, 10]], 0.3)).toBeCloseTo(3);
});
