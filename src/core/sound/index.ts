// Metro picks sound.web.ts on web and sound.ts everywhere else.
export { playChoice, playSound, prepareLickSounds, setSoundsOn, startSounds, stopSounds } from './sound';
export { syllablesOf } from './babble';
export type { Syllable } from './babble';
export { tickSound, waterSound } from './soundChoice';
export type { SoundChoice } from './soundChoice';
export type { Sound, SoundGroup } from './soundList';
