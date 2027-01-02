import type { UserProfile } from '@core/storage/types';
import { dailyTargets } from './dailyTargets';
import { readDayTargets, targetsToKeep } from './dayTargets';
import type { DayTargets, TargetSources } from './dayTargets';

const TODAY = '2026-12-24';
const profile = {
    name: 'Me', birthday: '1990-01-01', gender: 'M', height: 180, weight: 80, settings: { goalPhase: 'cut' },
    activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 },
} as unknown as UserProfile;
const sources: TargetSources = { profile, weight: 80, bodyFat: null, activities: {} };
const cut: DayTargets = { ...dailyTargets(profile, 80, 'cut', null, { date: TODAY }), phase: 'cut' };
const old: DayTargets = { calories: 3000, protein: 150, carbs: 130, fat: 80, phase: 'bulk' };

describe('targetsToKeep', () => {
    it('keeps today\'s, and writes it again only when it changed', () => {
        expect(targetsToKeep({}, TODAY, sources)).toEqual({ [TODAY]: cut });
        expect(targetsToKeep({ [TODAY]: cut }, TODAY, sources)).toEqual({});
        expect(targetsToKeep({ [TODAY]: old }, TODAY, sources)).toEqual({ [TODAY]: cut });
    });

    it('fills the days the app was not opened on, and leaves kept days alone', () => {
        const records = targetsToKeep({ '2026-12-20': old, '2026-12-21': old }, TODAY, sources);
        expect(Object.keys(records)).toEqual(['2026-12-22', '2026-12-23', TODAY]);
        expect(records['2026-12-22']).toEqual(cut);
    });

    it('gives each of these days the phase it had (#637)', () => {
        const bulking = { ...profile, settings: { ...profile.settings, goalPhase: 'bulk' } } as UserProfile;
        const records = targetsToKeep({ '2026-12-21': old }, TODAY, { ...sources, profileOn: date => (date < '2026-12-23' ? bulking : profile) });
        expect(Object.values(records).map(({ phase }) => phase)).toEqual(['bulk', 'cut', 'cut']);
    });

    it('keeps nothing while there are no real targets', () => {
        expect(targetsToKeep({}, TODAY, { ...sources, profile: null })).toEqual({});
        expect(targetsToKeep({}, TODAY, { ...sources, weight: null })).toEqual({});
    });
});

it('reads only complete records', () => {
    expect(readDayTargets(old)).toEqual(old);
    expect(readDayTargets({ ...old, fat: 'much' })).toBeNull();
    expect(readDayTargets(null)).toBeNull();
});
