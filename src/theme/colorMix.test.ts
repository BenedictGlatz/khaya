import { mixColors } from './colorMix';

describe('mixColors', () => {
    it('blends two colours', () => {
        expect(mixColors('#000000', '#ffffff', 0.5)).toBe('#808080');
        expect(mixColors('#131210', '#B5E550', 0)).toBe('#131210');
        expect(mixColors('#131210', '#B5E550', 1)).toBe('#b5e550');
    });

    it('reads short hex and rgb(a), and keeps the share between 0 and 1', () => {
        expect(mixColors('#fff', 'rgb(0, 0, 0)', 0.25)).toBe('#bfbfbf');
        expect(mixColors('rgba(255, 0, 0, 0.5)', '#0000ff', 2)).toBe('#0000ff');
    });

    it('takes the nearer colour when it cannot read one', () => {
        expect(mixColors('transparent', '#ffffff', 0.4)).toBe('transparent');
        expect(mixColors('transparent', '#ffffff', 0.6)).toBe('#ffffff');
    });
});
