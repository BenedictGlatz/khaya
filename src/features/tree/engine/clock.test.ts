import { createClock } from './clock';

// A page whose time the test moves on by hand.
let now = 0;
let frames = new Map<number, (time: number) => void>();
let lastFrame = 0;
const passTime = (ms: number): void => {
    now += ms;
    const due = [...frames.values()];
    frames = new Map();
    due.forEach((draw) => draw(now));
};

const real = { requestAnimationFrame: globalThis.requestAnimationFrame, cancelAnimationFrame: globalThis.cancelAnimationFrame };
beforeEach(() => {
    now = 1000;
    frames = new Map();
    jest.spyOn(performance, 'now').mockImplementation(() => now);
    globalThis.requestAnimationFrame = (draw) => {
        lastFrame += 1;
        frames.set(lastFrame, draw);
        return lastFrame;
    };
    globalThis.cancelAnimationFrame = (frame) => { frames.delete(frame); };
});
afterEach(() => {
    jest.restoreAllMocks();
    Object.assign(globalThis, real);
});

it('draws every moment up to the last one, and then ends', () => {
    const clock = createClock();
    const drawn: number[] = [];
    const onEnd = jest.fn();
    clock.play(1, (time) => drawn.push(time), onEnd);
    passTime(400);
    expect(clock.isPlaying()).toBe(true);
    expect(clock.elapsed()).toBe(400);
    passTime(700);
    expect(drawn).toEqual([0, 0.4, 1]);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(frames.size).toBe(0);
});

it('stands still while nobody sees it, and goes on where it was (#618)', () => {
    const clock = createClock();
    const drawn: number[] = [];
    clock.play(2, (time) => drawn.push(time), jest.fn());
    passTime(500);
    clock.setPaused(true);
    clock.setPaused(true);
    // Nothing is asked of the device meanwhile.
    expect(frames.size).toBe(0);
    passTime(60_000);
    expect(clock.elapsed()).toBe(500);
    clock.setPaused(false);
    expect(frames.size).toBe(1);
    passTime(100);
    expect(drawn).toEqual([0, 0.5, 0.6]);
});

it('begins what is played while it stands still only when it goes on', () => {
    const clock = createClock();
    const drawn: number[] = [];
    clock.setPaused(true);
    clock.play(1, (time) => drawn.push(time), jest.fn());
    passTime(5000);
    clock.setPaused(false);
    passTime(250);
    expect(drawn).toEqual([0, 0.25]);
});

it('can jump to the end while it stands still', () => {
    const clock = createClock();
    const onEnd = jest.fn();
    clock.play(1, jest.fn(), onEnd);
    clock.setPaused(true);
    clock.finish();
    clock.setPaused(false);
    passTime(5000);
    expect(onEnd).toHaveBeenCalledTimes(1);
});
