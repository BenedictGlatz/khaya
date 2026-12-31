/**
 * @jest-environment node
 */
import { mergeSleepSamples } from './sleepNights';
import type { SleepSample } from './sleepNights';

const moment = (text: string) => ({ text, ms: Date.parse(text) });
// Times of one winter, as '27 23:10'.
const at = (dayAndTime: string, offset = '+01:00') => moment(`2026-12-${dayAndTime.replace(' ', 'T')}:00${offset}`);
const sample = (start: string, end: string, kind?: string): SleepSample => ({ start: at(start), end: at(end), ...(kind ? { kind } : {}) });

describe('mergeSleepSamples', () => {
    it('makes one night of a watch\'s samples, without the time in bed and awake', () => {
        expect(mergeSleepSamples([
            sample('27 22:40', '28 07:10', 'In Bed'),
            sample('28 03:00', '28 06:50', 'REM'),
            sample('27 23:10', '28 01:00', 'Core'),
            sample('28 01:00', '28 02:30', 'Deep'),
            sample('28 02:30', '28 03:00', 'Awake'),
            sample('28 06:50', '28 07:05', 'Awake'),
        ])).toEqual([{ date: '2026-12-28', asleep: '23:10', awake: '06:50', minutes: 430, span: 460 }]);
    });

    it.each(['Im Bett', 'Wach', '0', '2'])('knows that "%s" is no sleep', kind => {
        expect(mergeSleepSamples([sample('27 23:00', '28 07:00', kind)])).toEqual([]);
    });

    it('counts time once that two apps cover, also a sample within another', () => {
        const nights = mergeSleepSamples([
            sample('27 23:00', '28 06:00', 'Schlafend'), sample('28 01:00', '28 02:00', 'Tief'), sample('27 23:30', '28 07:00', 'Kern'),
        ]);
        expect(nights).toEqual([{ date: '2026-12-28', asleep: '23:00', awake: '07:00', minutes: 480, span: 480 }]);
    });

    it('says no minutes asleep without the kinds', () => {
        expect(mergeSleepSamples([sample('27 23:00', '28 03:00'), sample('28 03:30', '28 07:00')]))
            .toEqual([{ date: '2026-12-28', asleep: '23:00', awake: '07:00', span: 480 }]);
    });

    it('leaves out naps, before and after the night, and names the night by the day of waking', () => {
        expect(mergeSleepSamples([
            sample('27 14:00', '27 14:40'), sample('28 00:20', '28 07:00'), sample('28 13:00', '28 14:00'), sample('28 22:00', '28 23:00'),
            sample('26 23:00', '27 06:00'),
        ]).map(({ date, asleep, awake }) => [date, asleep, awake])).toEqual([['2026-12-27', '23:00', '06:00'], ['2026-12-28', '00:20', '07:00']]);
    });

    it('keeps a night together up to two hours awake', () => {
        expect(mergeSleepSamples([sample('27 23:00', '28 02:00'), sample('28 04:00', '28 07:00')])).toMatchObject([{ asleep: '23:00', awake: '07:00' }]);
        expect(mergeSleepSamples([sample('27 23:00', '28 02:00'), sample('28 04:01', '28 08:00')])).toMatchObject([{ asleep: '04:01', awake: '08:00' }]);
    });

    it('measures the night the clocks change, and keeps the phone\'s times', () => {
        const start = moment('2026-10-24T23:00:00+02:00');
        const end = moment('2026-10-25T07:00:00+01:00');
        expect(mergeSleepSamples([{ start, end, kind: 'Asleep' }])).toEqual([{ date: '2026-10-25', asleep: '23:00', awake: '07:00', minutes: 540, span: 540 }]);
    });
});
