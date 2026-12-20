import { checkColor, checkNumber, checkPathData, checkPoints, checkTransform, formatNumber } from './svgValues';

describe('dish picture values', () => {
    it('writes numbers short and the same way each time', () => {
        expect(formatNumber(4.0)).toBe('4');
        expect(formatNumber(1.23456)).toBe('1.23');
        expect(formatNumber(-0.001)).toBe('0');
    });

    it('checks plain numbers against their range', () => {
        expect(checkNumber(' 2.50 ')).toEqual({ ok: true, value: '2.5' });
        expect(checkNumber('2px').ok).toBe(false);
        expect(checkNumber('-1', 0).ok).toBe(false);
    });

    it('takes palette colours in any case and none', () => {
        expect(checkColor('#e2b067')).toEqual({ ok: true, value: '#E2B067' });
        expect(checkColor('none')).toEqual({ ok: true, value: 'none' });
        expect(checkColor('red').ok).toBe(false);
    });

    it('rewrites path data and counts each command its numbers', () => {
        expect(checkPathData('M9,25C10 18 16 15 20 17z')).toEqual({ ok: true, value: 'M 9 25 C 10 18 16 15 20 17 z' });
        expect(checkPathData('M1-2l3.5.5')).toEqual({ ok: true, value: 'M 1 -2 l 3.5 0.5' });
        expect(checkPathData('L1 1').ok).toBe(false);
        expect(checkPathData('M1 1 X2').ok).toBe(false);
    });

    it('reads points as pairs', () => {
        expect(checkPoints('1 2, 3 4')).toEqual({ ok: true, value: '1,2 3,4' });
        expect(checkPoints('1 2 3').ok).toBe(false);
    });

    it('allows translate, rotate and scale only', () => {
        expect(checkTransform('translate(1,2) scale(0.5)')).toEqual({ ok: true, value: 'translate(1 2) scale(0.5)' });
        expect(checkTransform('skewX(10)').ok).toBe(false);
        expect(checkTransform('rotate(1 2)').ok).toBe(false);
    });
});
