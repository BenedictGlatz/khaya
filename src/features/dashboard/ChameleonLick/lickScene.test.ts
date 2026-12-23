import { HIT_AT, LAUNCH_AT, releaseTimes } from './lickMotion';
import type { LickInput, LickRelease } from './lickMotion';
import type { LickKind } from './lickOdds';
import { createLickScene } from './lickScene';
import type { LickStage, StageShape } from './stage';
import { CUT_SECONDS, SHOW, piecePose } from './suction';
import { TONGUE_TIPS } from './tongueTips';

const STAGE: LickStage = { width: 390, height: 844, feet: { x: 145, y: 332 }, unit: 1, target: { x: 201, y: 505 } };
const COLORS = { skin: '#B5E550', heart: '#F59DBB', bits: ['#B5E550', '#F59DBB'] };
const KINDS: LickKind[] = [...TONGUE_TIPS, 'glass', 'blackHole'];
const NO_DRAG = { x: 0, y: 0 };
const STUCK: LickInput = { release: null, drag: NO_DRAG };
const letGo = (by: LickRelease['by'], at: number, drag = NO_DRAG): LickInput => ({ release: { by, at, drag }, drag });
const keys = (shapes: StageShape[]): string[] => shapes.map(({ key }) => key);
const STEP = 1 / 30;

describe('createLickScene', () => {
    it.each(KINDS)('paints %s from start to end without a broken number or a key twice', (kind) => {
        const scene = createLickScene(kind, STAGE, COLORS);
        const input = kind === 'blackHole' ? STUCK : letGo('time', scene.letsGoAt);
        let time = 0;
        for (; !scene.isOverAt(time, input); time += STEP) {
            const shapes = scene.shapesAt(time, time < scene.letsGoAt ? STUCK : input);
            expect(new Set(keys(shapes)).size).toBe(shapes.length);
            shapes.forEach((shape) => expect(`${shape.d} ${shape.transform} ${shape.opacity} ${shape.strokeWidth}`).not.toMatch(/NaN|Infinity/));
            shapes.forEach(({ opacity = 1 }) => expect(opacity).toBeLessThanOrEqual(1));
        }
        expect(time).toBeLessThan(10);
    });

    it.each(KINDS)('ends %s with the chameleon back on its branch, looking right, and nothing else', (kind) => {
        const scene = createLickScene(kind, STAGE, COLORS);
        const input = kind === 'blackHole' ? STUCK : letGo('tap', 2);
        let time = 2;
        while (!scene.isOverAt(time + STEP, input)) time += STEP;
        const last = scene.shapesAt(time, input);
        expect(keys(last).every((key) => key.startsWith('figure'))).toBe(true);
        expect(last.every(({ transform }) => transform?.startsWith('translate(145 332) rotate(0) scale(0.62) matrix(1.00'))).toBe(true);
    });

    it('shows the tongue only between its start and its return', () => {
        const scene = createLickScene('heart', STAGE, COLORS);
        const input = letGo('swipe', 2.5, { x: 100, y: 40 });
        const hasTongue = (time: number): boolean => keys(scene.shapesAt(time, input)).includes('band');
        expect(hasTongue(LAUNCH_AT - 0.05)).toBe(false);
        expect(hasTongue(HIT_AT + 0.2)).toBe(true);
        expect(hasTongue(releaseTimes(input.release).back + 0.05)).toBe(false);
    });

    it.each(['time', 'tap', 'swipe'] as const)('leaves the print where it came off (%s), only the drops run down', (by) => {
        const scene = createLickScene('flower', STAGE, COLORS);
        const input = letGo(by, 2.9, by === 'swipe' ? { x: 100, y: 40 } : NO_DRAG);
        const from = releaseTimes(input.release).back;
        const films = [0.05, 0.4, 0.8, 1.2].map((after) => scene.shapesAt(from + after, input).find(({ key }) => key === 'film0')?.d);
        expect(films[0]).toBeTruthy();
        expect(new Set(films).size).toBe(1);
    });

    it('drops the broken pane once the tongue lets go', () => {
        const scene = createLickScene('glass', STAGE, COLORS);
        const shards = (time: number, input: LickInput): number => keys(scene.shapesAt(time, input)).filter((key) => key.startsWith('shard')).length;
        expect(shards(HIT_AT - 0.05, STUCK)).toBe(0);
        expect(shards(HIT_AT + 0.5, STUCK)).toBeGreaterThan(50);
        const input = letGo('tap', 2.5);
        expect(shards(2.5 + 1.5, input)).toBe(0);
        expect(scene.isOverAt(2.5 + 1.5, input)).toBe(false);
    });

    it('brightens the screen only once in the black hole\'s show', () => {
        const scene = createLickScene('blackHole', STAGE, COLORS);
        let flashes = 0;
        let before = 0;
        for (let time = 0; time < SHOW.ends; time += STEP) {
            const now = scene.shapesAt(time, STUCK).find(({ key }) => key === 'flash')?.opacity ?? 0;
            if (now > before) flashes += 1;
            before = now;
        }
        expect(flashes).toBe(1);
    });

    it('opens the hole in front of the beam, and lets the beam fall into it later on', () => {
        const scene = createLickScene('blackHole', STAGE, COLORS);
        const order = (time: number): string[] => keys(scene.shapesAt(time, STUCK));
        const isOverHole = (time: number): boolean => order(time).indexOf('beam1') > order(time).indexOf('core');
        expect(isOverHole(SHOW.isOpen)).toBe(false);
        expect(order((SHOW.losesHold + SHOW.isFlung) / 2)).not.toContain('beam1');
        expect(isOverHole(SHOW.isCaught + 0.1)).toBe(true);
    });

    it.each([SHOW.opens - 0.2, SHOW.isOpen, SHOW.isCaught + 0.1, SHOW.swallowsChameleon + 0.2])('has the laser in front of the chameleon at %s s', (time) => {
        const order = keys(createLickScene('blackHole', STAGE, COLORS).shapesAt(time, STUCK));
        const lastOfFigure = order.reduce((last, key, index) => (key.startsWith('figure') || key === 'mouth' ? index : last), -1);
        expect(lastOfFigure).toBeGreaterThan(-1);
        expect(order.indexOf('beam0')).toBeGreaterThan(lastOfFigure);
    });

    it('shoots a laser instead of the tongue, and never both', () => {
        const scene = createLickScene('blackHole', STAGE, COLORS);
        const seen = new Set<string>();
        for (let time = 0; time < SHOW.ends; time += STEP) keys(scene.shapesAt(time, STUCK)).forEach((key) => seen.add(key));
        expect(seen.has('beam1')).toBe(true);
        expect([...seen].some((key) => /^(band|tip|splash)/.test(key))).toBe(false);
    });

    it.each([2.4, 3.9, 4.6, 5.3, 6.25, 6.6, 7.4, 8.6])('can be cut short at %s s and is over soon after', (at) => {
        const scene = createLickScene('blackHole', STAGE, COLORS);
        const input = letGo('tap', at);
        const back = scene.shapesAt(at + CUT_SECONDS + 0.01, input);
        expect(keys(back).every((key) => key.startsWith('figure') || key === 'mouth')).toBe(true);
        expect(back[0]?.transform).toContain('translate(145 332) rotate(0) scale(0.62)');
        expect(scene.isOverAt(at + 1.5, input)).toBe(true);
    });
});

describe('piecePose', () => {
    const middle = { x: 195, y: 700 };
    const pose = (effect: 'none' | 'glass' | 'blackHole', time: number): ReturnType<typeof piecePose> => piecePose(effect, time, middle, STAGE.target, 0.3);

    it('leaves the page alone for a plain lick', () => expect(pose('none', 3)).toEqual({ x: 0, y: 0, turn: 0, scale: 1, stretch: 0, along: 0 }));

    it('only jolts it for a moment when the glass breaks', () => {
        expect(Math.hypot(pose('glass', HIT_AT + 0.02).x, pose('glass', HIT_AT + 0.02).y)).toBeGreaterThan(3);
        expect(pose('glass', HIT_AT + 0.6)).toEqual({ x: 0, y: 0, turn: 0, scale: 1, stretch: 0, along: 0 });
    });

    it('swallows a piece and gives it back exactly where it was', () => {
        const gone = pose('blackHole', SHOW.isPoint);
        expect(gone.scale).toBeLessThan(0.01);
        expect(middle.x + gone.x).toBeCloseTo(STAGE.target.x, 0);
        expect(middle.y + gone.y).toBeCloseTo(STAGE.target.y, 0);
        const back = pose('blackHole', SHOW.piecesBack + 0.1);
        expect(back.x).toBeCloseTo(0, 1);
        expect(back.y).toBeCloseTo(0, 1);
        expect(back.turn).toBeCloseTo(0, 1);
        expect(back.scale).toBeCloseTo(1, 3);
        expect(back.stretch).toBeCloseTo(0, 3);
    });
});
