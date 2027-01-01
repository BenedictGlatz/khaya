import { assumedNight, hoursAndMinutes, nightOf, parseSleepTime, readNight, readSleepDay, sleepDeviation, sleepMinutes, takeHealthSleep } from './sleep';

const night = (asleep: string, awake: string) => ({ asleep, awake });

describe('assumedNight (#566)', () => {
    it('runs from the bedtime for the hours given, past midnight too', () => {
        expect(assumedNight('23:30', 7)).toEqual({ asleep: '23:30', awake: '06:30' });
        expect(assumedNight('00:15', 8)).toEqual({ asleep: '00:15', awake: '08:15' });
    });
});

describe('sleep (#530)', () => {
    it('measures a night over midnight and one after it', () => {
        expect(sleepMinutes(night('23:10', '06:50'))).toBe(460);
        expect(sleepMinutes(night('00:30', '07:00'))).toBe(390);
        expect(hoursAndMinutes(460)).toEqual({ hours: 7, minutes: 40 });
    });

    it('takes the minutes asleep where they are known', () => {
        expect(sleepMinutes({ ...night('23:10', '06:50'), minutes: 431 })).toBe(431);
    });

    it.each([['23:10', '23:10'], ['2310', '23:10'], ['7.05', '07:05'], ['710', '07:10'], [' 0:30 ', '00:30']])('reads %s', (text, time) => {
        expect(parseSleepTime(text)).toBe(time);
    });
    it.each(['', '7', '24:00', '12:60', 'late'])('refuses %j', text => expect(parseSleepTime(text)).toBeNull());

    it('drops nonsense when reading', () => {
        expect(readNight({ asleep: '23:10', awake: '06:50', minutes: -3 })).toEqual(night('23:10', '06:50'));
        expect(readNight({ asleep: '23:10' })).toBeNull();
        expect(readNight(night('07:00', '07:00'))).toBeNull();
        expect(readNight(night('25:00', '07:00'))).toBeNull();
        expect(readSleepDay(undefined)).toEqual({ typed: null, health: null });
    });

    it('lets the typed night count before the one from Apple Health', () => {
        const [typed, health] = [night('22:00', '06:00'), night('23:00', '07:00')];
        expect(nightOf({ typed, health })).toBe(typed);
        expect(nightOf({ typed: null, health })).toBe(health);
        expect(nightOf({ typed: null, health: null })).toBeNull();
    });

    it('takes a night from Apple Health only when it is another one', () => {
        const health = { ...night('23:00', '07:00'), minutes: 440 };
        expect(takeHealthSleep(undefined, health)).toEqual({ healthSleep: health });
        expect(takeHealthSleep({ healthSleep: health }, health)).toBeNull();
        expect(takeHealthSleep({ healthSleep: health }, { ...health, minutes: 450 })).toEqual({ healthSleep: { ...health, minutes: 450 } });
        expect(takeHealthSleep(undefined, night('x', '07:00'))).toBeNull();
    });

    it('says how far the times lie from their average, also around midnight', () => {
        expect(sleepDeviation([night('23:30', '07:00'), night('00:30', '07:00')])).toBeNull();
        expect(sleepDeviation(Array(3).fill(night('23:30', '07:00')))).toBe(0);
        // 30 minutes either side of midnight, waking at the same time.
        const around = [night('23:30', '07:00'), night('00:30', '07:00')];
        expect(sleepDeviation([...around, ...around])).toBe(15);
    });
});
