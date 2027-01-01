// Every sound of the app, and which switch in the settings it belongs to. Made for the app, all in one
// family: a small wooden kalimba in C pentatonic, water, and the chameleon's own voice.

/** The two switches in Settings → General. */
export type SoundGroup = 'app' | 'chameleon';

/** The app's own sounds: something is done, poured or saved. */
export const APP_SOUNDS = [
    'tick', 'untick', 'done', 'glass', 'glass-back', 'bubble', 'water-goal', 'purchase', 'weigh-in', 'phase', 'week', 'sip', 'sauna',
] as const;
/** The chameleon's small ones: prodded in the profile, catching the accent colour or an entry, swallowing what is deleted, and the syllables of its talk. */
export const CHAMELEON_SOUNDS = ['pat', 'poke', 'catch', 'gulp', 'say-1', 'say-2', 'say-3', 'say-4'] as const;
/** Those of its lick (`ChameleonLick`): larger files, loaded only once it is patted. */
export const LICK_SOUNDS = ['curious', 'shoot', 'splat', 'unstick', 'hearts', 'glass-hit', 'glass-fall', 'black-hole', 'back'] as const;

/** The name of a sound, which is also its file's. */
export type Sound = (typeof APP_SOUNDS)[number] | (typeof CHAMELEON_SOUNDS)[number] | (typeof LICK_SOUNDS)[number];

/**
 * The switch a sound belongs to.
 * @param sound - Which one
 * @returns Its group
 */
export const groupOf = (sound: Sound): SoundGroup => ((APP_SOUNDS as readonly string[]).includes(sound) ? 'app' : 'chameleon');
