import fs from 'fs';
import path from 'path';
import { APP_SOUNDS, CHAMELEON_SOUNDS, LICK_SOUNDS, groupOf } from './soundList';

describe('soundList', () => {
    it('has exactly one file for every sound', () => {
        const files = fs.readdirSync(path.join(__dirname, 'files')).map((file) => file.replace(/\.mp3$/, ''));
        expect([...files].sort()).toEqual([...APP_SOUNDS, ...CHAMELEON_SOUNDS, ...LICK_SOUNDS].sort());
    });

    it('keeps the chameleon and the app on switches of their own', () => {
        expect(groupOf('tick')).toBe('app');
        expect(groupOf('poke')).toBe('chameleon');
        expect(groupOf('black-hole')).toBe('chameleon');
    });
});
