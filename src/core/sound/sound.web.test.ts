/** @jest-environment jsdom */
import { playSound, setSoundsOn, startSounds, stopSounds } from './sound.web';

jest.mock('expo-asset', () => ({ Asset: { fromModule: () => ({ uri: 'sound.mp3' }) } }));

const started: { rate: number; volume: number }[] = [];
const ramped = jest.fn();
let contexts = 0;

class FakeAudioContext {
    state = 'running';
    currentTime = 0;
    destination = {};
    constructor() { contexts += 1; }
    resume = () => Promise.resolve();
    suspend = () => { this.state = 'suspended'; return Promise.resolve(); };
    decodeAudioData = () => Promise.resolve({});
    createGain = () => {
        const gain = { value: 0, setValueAtTime: jest.fn(), linearRampToValueAtTime: ramped };
        return { gain, connect: jest.fn() };
    };
    createBufferSource = () => {
        const source = {
            buffer: null, playbackRate: { value: 1 }, onended: null, stop: jest.fn(),
            out: { gain: { value: 0 } },
            connect: (node: { gain: { value: number } }) => { source.out = node; return node; },
            start: () => { started.push({ rate: source.playbackRate.value, volume: source.out.gain.value }); },
        };
        return source;
    };
}

// Lets the loading of the files, all promises, come to its end.
const settle = async (): Promise<void> => { for (let turn = 0; turn < 10; turn++) await Promise.resolve(); };

describe('sound on the web', () => {
    let stopListening: () => void;
    beforeAll(async () => {
        jest.useFakeTimers();
        Object.assign(globalThis, { AudioContext: FakeAudioContext, fetch: () => Promise.resolve({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)) }) });
        stopListening = startSounds();
        playSound('tick');
        expect(contexts).toBe(0);
        document.dispatchEvent(new Event('touchend'));
        await settle();
    });
    beforeEach(() => { started.length = 0; ramped.mockClear(); });
    afterAll(() => { stopListening(); jest.useRealTimers(); });

    it('wakes with the first touch and makes only one audio context', () => {
        document.dispatchEvent(new Event('click'));
        expect(contexts).toBe(1);
        playSound('tick', 1.5);
        expect(started).toHaveLength(1);
        expect(started[0]?.rate).toBe(1.5);
    });

    it('plays the everyday sounds more quietly than the chameleon', () => {
        playSound('tick');
        playSound('poke');
        expect(started[0]?.volume ?? 1).toBeLessThan(started[1]?.volume ?? 0);
    });

    it('has a switch for each group', () => {
        setSoundsOn('app', false);
        playSound('tick');
        playSound('poke');
        expect(started).toHaveLength(1);
        setSoundsOn('app', true);
    });

    it('stops only the group it is asked to', () => {
        stopSounds('app');
        stopSounds('chameleon');
        ramped.mockClear();
        playSound('tick');
        stopSounds('chameleon');
        expect(ramped).not.toHaveBeenCalled();
        stopSounds('app');
        expect(ramped).toHaveBeenCalledTimes(1);
    });
});
