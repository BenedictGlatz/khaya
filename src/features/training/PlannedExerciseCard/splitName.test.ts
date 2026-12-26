import { splitName } from './splitName';

it('puts what is in brackets at the end below the name', () => {
    expect(splitName('Bench press (barbell)')).toEqual({ title: 'Bench press', detail: 'barbell' });
    expect(splitName('Row')).toEqual({ title: 'Row' });
    expect(splitName('Row (1) arm')).toEqual({ title: 'Row (1) arm' });
    expect(splitName('(warm-up)')).toEqual({ title: '(warm-up)' });
});
