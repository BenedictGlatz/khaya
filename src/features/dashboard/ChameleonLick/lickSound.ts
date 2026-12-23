// The sounds of the lick on iOS and Android: none so far, the app reaches the iPhone as the web app
// (ADR 0012). The web has its own in lickSound.web.ts.
import type { LickSound } from './lickCues';

/**
 * Gets the sounds ready; the web needs a touch for that.
 * @returns Nothing
 */
export const prepareSounds = (): void => undefined;

/**
 * Plays a sound.
 * @param _sound - Which one
 * @param _rate - How fast and high it is played, 1 as recorded
 * @returns Nothing
 */
export const playSound = (_sound: LickSound, _rate = 1): void => undefined;

/**
 * Fades out whatever is playing.
 * @returns Nothing
 */
export const stopSounds = (): void => undefined;

/**
 * Turns the sounds on or off, as the user has set it.
 * @param _isOn - Whether there are sounds
 * @returns Nothing
 */
export const setSoundsOn = (_isOn: boolean): void => undefined;
