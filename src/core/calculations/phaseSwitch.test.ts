import { changePhaseGoal, phaseEndMoved, switchPhase } from './phaseSwitch';

const TODAY = new Date(2027, 0, 2);
const GOAL = { kind: 'weight', weight: 89 } as const;
const running = { phase: 'cut', goal: GOAL, from: { date: '2026-12-01', weight: 97 } };
const tracker = { mode: 'auto', adjustment: { phase: 'cut', kcal: -100, changedOn: '2026-12-20' } };

describe('switchPhase', () => {
    it('starts the phase planned next with its dates and its goal, from today\'s weight', () => {
        const settings = { goalPhase: 'maintenance', plannedPhases: [{ phase: 'cut', weeks: 12, goal: GOAL }, { phase: 'bulk', weeks: 4 }] };
        expect(switchPhase(settings, 'cut', TODAY, 95)).toEqual({
            changes: { goalPhase: 'cut', plannedPhases: [{ phase: 'bulk', weeks: 4 }], phaseGoal: { phase: 'cut', goal: GOAL, from: { date: '2027-01-02', weight: 95 } } },
            dates: { start: '2027-01-02', end: '2027-03-26' },
        });
    });

    it('drops what belonged to the phase before', () => {
        const settings = { goalPhase: 'cut', phaseGoal: running, smartTracker: tracker, refeedDays: ['2027-01-05'] };
        expect(switchPhase(settings, 'bulk', TODAY, 95)).toEqual({
            changes: { goalPhase: 'bulk', phaseGoal: null, refeedDays: [], smartTracker: expect.objectContaining({ mode: 'auto', adjustment: null }) },
            dates: null,
        });
    });

    it('changes nothing for the phase that runs already, and writes nothing that was not there', () => {
        expect(switchPhase({ goalPhase: 'cut', phaseGoal: running }, 'cut', TODAY, 95).changes).toEqual({ goalPhase: 'cut' });
        expect(switchPhase({ goalPhase: 'cut' }, 'bulk', TODAY, 95).changes).toEqual({ goalPhase: 'bulk' });
    });
});

describe('changePhaseGoal', () => {
    it('sets a goal from today and lets the smart target start over', () => {
        expect(changePhaseGoal({ goalPhase: 'cut', smartTracker: tracker }, GOAL, TODAY, 95)).toMatchObject({
            phaseGoal: { phase: 'cut', goal: GOAL, from: { date: '2027-01-02', weight: 95 } }, smartTracker: { adjustment: null },
        });
    });

    it('takes it back', () => {
        expect(changePhaseGoal({ goalPhase: 'cut', phaseGoal: running }, null, TODAY, 95)).toEqual({ phaseGoal: null });
    });

    it('leaves the smart target alone when the calories stay, as when only the length changed', () => {
        const percent = { kind: 'percent', percent: -20 } as const;
        expect(changePhaseGoal({ goalPhase: 'cut', smartTracker: tracker }, null, TODAY, 95)).toEqual({});
        expect(changePhaseGoal({ goalPhase: 'cut', smartTracker: tracker, phaseGoal: { ...running, goal: percent } }, percent, TODAY, 95)).toEqual({});
    });
});

describe('phaseEndMoved', () => {
    it('heads for the same weight anew', () => {
        expect(phaseEndMoved({ goalPhase: 'cut', phaseGoal: running }, TODAY, 95)).toEqual({ phaseGoal: { ...running, from: { date: '2027-01-02', weight: 95 } } });
        expect(phaseEndMoved({ goalPhase: 'cut', phaseGoal: running }, TODAY, null).phaseGoal?.from.weight).toBe(97);
    });

    it('leaves calories in percent and the general percentage alone', () => {
        expect(phaseEndMoved({ goalPhase: 'cut', phaseGoal: { ...running, goal: { kind: 'percent', percent: -20 } } }, TODAY, 95)).toEqual({});
        expect(phaseEndMoved({ goalPhase: 'cut' }, TODAY, 95)).toEqual({});
    });
});
