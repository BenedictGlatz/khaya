// Sounds in the browser, through Web Audio: loaded and decoded ahead, so they start at once. Without
// sound (an old browser, no network on the first visit) everything else works the same.
import { Asset } from 'expo-asset';
import { createLogger } from '@core/logger';
import type { SoundChoice } from './soundChoice';
import { LICK_SOUNDS, groupOf } from './soundList';
import type { Sound, SoundGroup } from './soundList';

const logger = createLogger('sound');

/* eslint-disable @typescript-eslint/no-require-imports -- Metro bundles sound files only through require. */
const FILES: Record<Sound, number> = {
    tick: require('./files/tick.mp3'),
    untick: require('./files/untick.mp3'),
    done: require('./files/done.mp3'),
    glass: require('./files/glass.mp3'),
    'glass-back': require('./files/glass-back.mp3'),
    bubble: require('./files/bubble.mp3'),
    'water-goal': require('./files/water-goal.mp3'),
    purchase: require('./files/purchase.mp3'),
    'weigh-in': require('./files/weigh-in.mp3'),
    phase: require('./files/phase.mp3'),
    week: require('./files/week.mp3'),
    sip: require('./files/sip.mp3'),
    sauna: require('./files/sauna.mp3'),
    pat: require('./files/pat.mp3'),
    poke: require('./files/poke.mp3'),
    catch: require('./files/catch.mp3'),
    gulp: require('./files/gulp.mp3'),
    'say-1': require('./files/say-1.mp3'),
    'say-2': require('./files/say-2.mp3'),
    'say-3': require('./files/say-3.mp3'),
    'say-4': require('./files/say-4.mp3'),
    curious: require('./files/curious.mp3'),
    shoot: require('./files/shoot.mp3'),
    splat: require('./files/splat.mp3'),
    unstick: require('./files/unstick.mp3'),
    hearts: require('./files/hearts.mp3'),
    'glass-hit': require('./files/glass-hit.mp3'),
    'glass-fall': require('./files/glass-fall.mp3'),
    'black-hole': require('./files/black-hole.mp3'),
    back: require('./files/back.mp3'),
};
/* eslint-enable @typescript-eslint/no-require-imports */

// The everyday sounds stay in the background; the chameleon may be heard.
const VOLUME: Record<SoundGroup, number> = { app: 0.45, chameleon: 0.65 };
const FADE_SECONDS = 0.12;
// With nothing to play the sound goes to sleep after this long, to spare the battery.
const SLEEP_AFTER_MS = 20_000;
// Waking takes a moment. A sound that would come later than this after its touch is left out.
const LATEST_MS = 250;
const WAKING_EVENTS = ['touchend', 'click', 'keydown'] as const;

interface Playing {
    source: AudioBufferSourceNode;
    gain: GainNode;
    group: SoundGroup;
}

let context: AudioContext | null = null;
let sleepTimer: ReturnType<typeof setTimeout> | undefined;
const isOn: Record<SoundGroup, boolean> = { app: true, chameleon: true };
const buffers = new Map<Sound, AudioBuffer>();
// What is being loaded or is there; a failed one is taken out, so the next touch tries again.
const requested = new Set<Sound>();
const playing = new Set<Playing>();

const load = (audio: AudioContext, sounds: readonly Sound[]): void => {
    for (const sound of sounds) {
        if (requested.has(sound) || !isOn[groupOf(sound)]) continue;
        requested.add(sound);
        fetch(Asset.fromModule(FILES[sound]).uri)
            .then((response) => response.arrayBuffer())
            .then((data) => audio.decodeAudioData(data))
            .then((buffer) => { buffers.set(sound, buffer); })
            .catch((error: unknown) => {
                requested.delete(sound);
                logger.warn(`The sound ${sound} could not be loaded:`, error);
            });
    }
};

const sleepLater = (): void => {
    clearTimeout(sleepTimer);
    sleepTimer = setTimeout(() => {
        if (playing.size > 0) sleepLater();
        else void context?.suspend().catch(() => undefined);
    }, SLEEP_AFTER_MS);
};

const SMALL_SOUNDS = (Object.keys(FILES) as Sound[]).filter((sound) => !(LICK_SOUNDS as readonly string[]).includes(sound));

// On every touch: browsers allow sound only from one on, and iOS stops it while the app is in the background.
const wake = (): void => {
    if (typeof AudioContext === 'undefined' || (!isOn.app && !isOn.chameleon)) return;
    if (!context) {
        // Mixes with the user's music instead of stopping it, and keeps quiet on a muted iPhone.
        const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
        if (session) session.type = 'ambient';
        context = new AudioContext();
    }
    load(context, SMALL_SOUNDS);
    if (context.state !== 'running') void context.resume().catch(() => undefined);
    sleepLater();
};

/**
 * Lets the first touch wake the sounds; browsers allow none before. Called once, as the app starts.
 * @returns Stops listening
 */
export const startSounds = (): (() => void) => {
    const options = { capture: true, passive: true } as const;
    WAKING_EVENTS.forEach((event) => document.addEventListener(event, wake, options));
    return () => WAKING_EVENTS.forEach((event) => document.removeEventListener(event, wake, options));
};

/** Loads the larger sounds of the chameleon's lick; called from a touch on it. */
export const prepareLickSounds = (): void => {
    wake();
    if (context) load(context, LICK_SOUNDS);
};

const startNow = (audio: AudioContext, buffer: AudioBuffer, group: SoundGroup, rate: number): void => {
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = VOLUME[group];
    source.connect(gain).connect(audio.destination);
    const entry: Playing = { source, gain, group };
    playing.add(entry);
    source.onended = () => { playing.delete(entry); };
    source.start();
    sleepLater();
};

/**
 * Plays a sound, if it is on and loaded by now.
 * @param sound - Which one
 * @param rate - How fast and high it is played, 1 as recorded
 */
export const playSound = (sound: Sound, rate = 1): void => {
    const group = groupOf(sound);
    const buffer = buffers.get(sound);
    const audio = context;
    if (!isOn[group] || !buffer || !audio) return;
    if (audio.state === 'running') {
        startNow(audio, buffer, group, rate);
        return;
    }
    const asked = Date.now();
    audio.resume()
        .then(() => { if (Date.now() - asked < LATEST_MS) startNow(audio, buffer, group, rate); })
        .catch(() => undefined);
};

/**
 * Plays what `tickSound` or `waterSound` chose.
 * @param choice - The sound, or null for none
 */
export const playChoice = (choice: SoundChoice | null): void => {
    if (choice) playSound(choice.sound, choice.rate);
};

/**
 * Fades out whatever a group is playing.
 * @param group - Which switch the sounds belong to
 */
export const stopSounds = (group: SoundGroup): void => {
    if (!context) return;
    const now = context.currentTime;
    for (const entry of playing) {
        if (entry.group !== group) continue;
        entry.gain.gain.setValueAtTime(entry.gain.gain.value, now);
        entry.gain.gain.linearRampToValueAtTime(0, now + FADE_SECONDS);
        entry.source.stop(now + FADE_SECONDS);
        playing.delete(entry);
    }
};

/**
 * Turns a group of sounds on or off, as the user has set it.
 * @param group - Which switch
 * @param next - Whether its sounds are heard
 */
export const setSoundsOn = (group: SoundGroup, next: boolean): void => {
    isOn[group] = next;
    if (!next) stopSounds(group);
};
