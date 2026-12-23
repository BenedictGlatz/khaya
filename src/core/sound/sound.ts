// Sounds on iOS and Android: none so far, the app reaches the iPhone as the web app (ADR 0012). The web
// has its own in sound.web.ts.
import type { SoundChoice } from './soundChoice';
import type { Sound, SoundGroup } from './soundList';

/**
 * Lets the first touch wake the sounds; the web needs one for that. Called once, as the app starts.
 * @returns Stops listening
 */
export const startSounds = (): (() => void) => () => undefined;

/**
 * Loads the larger sounds of the chameleon's lick.
 * @returns Nothing
 */
export const prepareLickSounds = (): void => undefined;

/**
 * Plays a sound.
 * @param _sound - Which one
 * @param _rate - How fast and high it is played, 1 as recorded
 * @returns Nothing
 */
export const playSound = (_sound: Sound, _rate = 1): void => undefined;

/**
 * Plays what `tickSound` or `waterSound` chose.
 * @param _choice - The sound, or null for none
 * @returns Nothing
 */
export const playChoice = (_choice: SoundChoice | null): void => undefined;

/**
 * Fades out whatever a group is playing.
 * @param _group - Which switch the sounds belong to
 * @returns Nothing
 */
export const stopSounds = (_group: SoundGroup): void => undefined;

/**
 * Turns a group of sounds on or off, as the user has set it.
 * @param _group - Which switch
 * @param _isOn - Whether its sounds are heard
 * @returns Nothing
 */
export const setSoundsOn = (_group: SoundGroup, _isOn: boolean): void => undefined;
