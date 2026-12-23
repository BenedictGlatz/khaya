// The sounds of the lick in the browser, through Web Audio: all of them are loaded and decoded ahead,
// so they start on the very frame they belong to. Without sound (an old browser, no network on the
// first visit) everything else works the same.
import { Asset } from 'expo-asset';
import { createLogger } from '@core/logger';
import type { LickSound } from './lickCues';

const logger = createLogger('lickSound');

/* eslint-disable @typescript-eslint/no-require-imports -- Metro bundles sound files only through require. */
const FILES: Record<LickSound, number> = {
    pat: require('./sounds/pat.mp3'),
    curious: require('./sounds/curious.mp3'),
    shoot: require('./sounds/shoot.mp3'),
    splat: require('./sounds/splat.mp3'),
    unstick: require('./sounds/unstick.mp3'),
    hearts: require('./sounds/hearts.mp3'),
    'glass-hit': require('./sounds/glass-hit.mp3'),
    'glass-fall': require('./sounds/glass-fall.mp3'),
    'black-hole': require('./sounds/black-hole.mp3'),
    back: require('./sounds/back.mp3'),
};
/* eslint-enable @typescript-eslint/no-require-imports */

const VOLUME = 0.65;
const FADE_SECONDS = 0.12;

let context: AudioContext | null = null;
let isOn = true;
const buffers = new Map<LickSound, AudioBuffer>();
const playing = new Set<{ source: AudioBufferSourceNode; gain: GainNode }>();

const load = async (audio: AudioContext): Promise<void> => {
    await Promise.all((Object.keys(FILES) as LickSound[]).map(async (sound) => {
        const response = await fetch(Asset.fromModule(FILES[sound]).uri);
        buffers.set(sound, await audio.decodeAudioData(await response.arrayBuffer()));
    }));
};

/**
 * Gets the sounds ready. Browsers allow sound only from a touch on, so this is called from one; also
 * later on, since iOS puts the sound to sleep when the app was in the background.
 */
export const prepareSounds = (): void => {
    if (!isOn || typeof AudioContext === 'undefined') return;
    if (!context) {
        // Mixes with the user's music instead of stopping it, and keeps quiet on a muted iPhone.
        const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
        if (session) session.type = 'ambient';
        const audio = new AudioContext();
        context = audio;
        load(audio).catch((error: unknown) => {
            logger.warn('The sounds could not be loaded:', error);
            // The next touch tries again.
            void audio.close().catch(() => undefined);
            if (context === audio) context = null;
        });
    }
    if (context.state !== 'running') void context.resume().catch(() => undefined);
};

/**
 * Plays a sound, if it is loaded by now.
 * @param sound - Which one
 * @param rate - How fast and high it is played, 1 as recorded
 */
export const playSound = (sound: LickSound, rate = 1): void => {
    const buffer = buffers.get(sound);
    if (!isOn || !buffer || context?.state !== 'running') return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = VOLUME;
    source.connect(gain).connect(context.destination);
    const entry = { source, gain };
    playing.add(entry);
    source.onended = () => { playing.delete(entry); };
    source.start();
};

/** Fades out whatever is playing. */
export const stopSounds = (): void => {
    if (!context) return;
    const now = context.currentTime;
    for (const { source, gain } of playing) {
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + FADE_SECONDS);
        source.stop(now + FADE_SECONDS);
    }
    playing.clear();
};

/**
 * Turns the sounds on or off, as the user has set it.
 * @param next - Whether there are sounds
 */
export const setSoundsOn = (next: boolean): void => {
    isOn = next;
    if (!next) stopSounds();
};
