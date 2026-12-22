import { nextSkin } from './useChameleonWalk';

describe('nextSkin', () => {
    it('keeps the skin while the tongue has not caught the colour', () => {
        expect(nextSkin('#ff0000', '#0000ff', 0.5, 0.016)).toBe('#ff0000');
    });

    it('blends towards the colour while the tongue holds it, and lands on it exactly', () => {
        let skin = '#ff0000';
        const seen: string[] = [];
        for (let frame = 0; frame < 120; frame++) {
            skin = nextSkin(skin, '#0000ff', 1, 0.016);
            seen.push(skin);
        }
        expect(seen[0]).not.toBe('#ff0000');
        expect(seen[0]).not.toBe('#0000ff');
        expect(skin).toBe('#0000ff');
    });

    it('does not change in a moment without time', () => {
        expect(nextSkin('#ff0000', '#0000ff', 1, 0)).toBe('#ff0000');
    });
});
