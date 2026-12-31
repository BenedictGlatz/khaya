import {
    ARRIVE_MS, FALL_MS, OPEN_MS, READY_MS, SACK_GONE_MS, SHAKE_MS, arriveWay, bellyLight, between, breath, groundAway, loopOpen, neckOpen, sackHigh, sackPlace, sackSeen,
    sackShrinks, sackSinks, sackTurn, sackWide, seedFall, seedJump, skyComes,
} from './choiceMotion';

describe('the sack', () => {
    it('begins and ends upright, unstretched and in its place', () => {
        for (const time of [0, OPEN_MS]) {
            expect(sackTurn(time)).toBeCloseTo(0);
            expect(sackWide(time)).toBeCloseTo(1);
            expect(sackHigh(time)).toBeCloseTo(1);
        }
    });

    it('keeps its place while the seeds come out, and fades away once the last one has left its neck', () => {
        const width = (time: number): number => sackPlace(time, 300, 240);
        const lastOut = Array.from({ length: 300 }, (_, step) => step * 10).find((time) => seedJump(2, 0, 0, 100).isOutAt(time)) ?? 0;
        expect([width(0), width(SHAKE_MS)]).toEqual([300, 300]);
        expect(width(1300)).toBeCloseTo(240);
        expect(width(OPEN_MS)).toBe(240);
        expect([sackSeen(1620), sackShrinks(1620), sackSinks(1620)]).toEqual([1, 1, 0]);
        expect(sackSeen(lastOut)).toBeGreaterThan(0.9);
        expect([sackSeen(SACK_GONE_MS), sackShrinks(SACK_GONE_MS), sackSinks(SACK_GONE_MS)]).toEqual([0, 0.86, 0.03]);
        // Before the seeds can be tapped.
        expect(SACK_GONE_MS).toBeLessThan(READY_MS);
    });

    it('slips its loop first, then its neck springs open once', () => {
        expect([loopOpen(0), neckOpen(500), loopOpen(560)]).toEqual([0, 0, 1]);
        const later = Array.from({ length: 150 }, (_, step) => neckOpen(500 + step * 10));
        expect(Math.max(...later)).toBeGreaterThan(1.01);
        expect(neckOpen(OPEN_MS)).toBe(1);
    });

    it('loses the light of each seed as it leaves', () => {
        expect([0, 1, 2].map((index) => bellyLight(SHAKE_MS, index))).toEqual([1, 1, 1]);
        expect([0, 1, 2].map((index) => bellyLight(SHAKE_MS + 560, index) > 0)).toEqual([false, true, true]);
        expect([0, 1, 2].map((index) => bellyLight(READY_MS, index))).toEqual([0, 0, 0]);
    });
});

describe('the seeds', () => {
    it.each([0, 1, 2])('seed %i jumps from the sack to its place', (index) => {
        const jump = seedJump(index, 40, -200, 130);
        const [leaves, lands] = jump.span;
        expect([jump.x(leaves), jump.y(leaves), jump.size(leaves), jump.opacity(leaves)]).toEqual([40, -200, 0.25, 0]);
        expect(jump.x(lands)).toBeCloseTo(0);
        expect(jump.y(lands)).toBeCloseTo(0);
        expect([jump.size(lands), jump.turn(lands), jump.opacity(lands)].map(Math.abs)).toEqual([1, 0, 1]);
        // Straight up out of the neck, behind the front wall, and only then aside and in front.
        const way = Array.from({ length: 50 }, (_, step) => leaves + step * 16);
        expect(Math.min(...way.map(jump.y))).toBeLessThan(-300);
        for (const time of way) if (!jump.isOutAt(time)) expect(jump.x(time)).toBeCloseTo(40);
        expect([jump.isOutAt(leaves), jump.isOutAt(lands)]).toEqual([false, true]);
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
