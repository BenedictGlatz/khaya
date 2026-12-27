import { act, fireEvent, screen } from '@testing-library/react-native';
import { addDays, toLocalISODate } from '@core/utils/dates';
import DatePickerModal from '@shared/DatePickerModal';
import { day, names, onClose, plan, press, resetStore, rhythm, show, device, title, weekly } from './PlanSheet.test-helper';

// Nothing moves: what is looked at is where things lead.
jest.mock('@shared/useReducedMotion', () => ({ useReducedMotion: () => true }));

beforeEach(resetStore);

describe('the tab "Ablauf" by weekdays', () => {
    it('opens a training with a tap, and the tab leads back to the week', async () => {
        await show([weekly], { step: 'flow' });
        expect(screen.getByTestId('weekday-mon-1')).toHaveTextContent(/Push/);
        await press('weekday-mon-2');
        expect(title()).toHaveTextContent('Pull');
        await press('plan-tab-flow');
        expect(screen.getByTestId('plan-flow')).toBeTruthy();
        await press('weekday-tue-rest');
        expect(screen.getByTestId('unit-1')).toBeTruthy();
    });

    it('makes a training without a day, which every day then offers', async () => {
        await show([weekly], { step: 'flow' });
        await press('flow-new');
        expect(plan()?.days[2]?.weekdays ?? []).toEqual([]);
        await press('day-done');
        await press('weekday-fri');
        await press('unit-3');
        expect(plan()?.days[2]?.weekdays).toEqual([5]);
    });

    it('makes the first training with a tap on a day, as there is none to choose', async () => {
        await show([{ ...weekly, days: [] }], { step: 'flow' });
        await press('weekday-fri');
        expect(plan()?.days).toEqual([expect.objectContaining({ weekdays: [5], exercises: [] })]);
        expect(screen.getByTestId('plan-day')).toBeTruthy();
    });

    it('moves the choice to another day, and closes it by its key, beside it, or with the tab', async () => {
        await show([weekly], { step: 'flow' });
        await press('weekday-mon');
        await press('weekday-tue');
        await press('unit-2');
        expect(plan()?.days[1]?.weekdays).toEqual([1, 2, 4]);
        await press('weekday-tue');
        expect(screen.queryByTestId('day-choice')).toBeNull();
        await press('weekday-mon');
        await press('day-choice-close');
        expect(screen.queryByTestId('day-choice')).toBeNull();
        await press('weekday-mon');
        await press('plan-tab-muscles');
        await press('plan-tab-flow');
        expect(screen.queryByTestId('day-choice')).toBeNull();
    });

    it('puts trainings on a day in the order they are tapped, and takes them off', async () => {
        await show([weekly], { step: 'flow' });
        await press('weekday-tue');
        await press('unit-2');
        await press('unit-1');
        const onTuesday = plan()?.days.filter(({ weekdays }) => weekdays?.includes(2)).map(({ name }) => name);
        expect(onTuesday).toEqual(expect.arrayContaining(['Push', 'Pull']));
        await press('unit-1');
        expect(plan()?.days.find(({ name }) => name === 'Push')?.weekdays).toEqual([1]);
    });

    it('makes a new training on a day and goes on to it; done, it leads back, and done there closes the sheet', async () => {
        await show([weekly], { step: 'flow' });
        await press('weekday-wed');
        await press('unit-new');
        expect(plan()?.days[2]).toMatchObject({ weekdays: [3], exercises: [] });
        expect(title()).toHaveTextContent(plan()?.days[2]?.name ?? '');
        // Not renamed yet: its exercises say what it is.
        expect(screen.queryByTestId('plan-name')).toBeNull();
        await press('day-done');
        expect(screen.getByTestId('weekday-wed')).toBeTruthy();
        expect(onClose).not.toHaveBeenCalled();
        await press('flow-done');
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('takes no fifth training', async () => {
        const days = ['a', 'b', 'c', 'd', 'e'].map((id, index) => day(id, { weekdays: index < 4 ? [1] : [] }));
        await show([{ ...weekly, days }], { step: 'flow' });
        await press('weekday-mon');
        await press('unit-new');
        expect(plan()?.days).toHaveLength(5);
        await press('unit-5');
        expect(plan()?.days[4]?.weekdays).toEqual([]);
    });
});

describe('the tab "Ablauf" in a rhythm', () => {
    it('starts on a date, today or later, and opens a training by its name', async () => {
        await show([{ ...rhythm, rhythmFrom: { date: toLocalISODate(addDays(new Date(), -1)), dayId: 'Push' } }], { step: 'flow' });
        const start = () => screen.getByTestId('rhythm-start');
        // Day 1 was yesterday.
        expect(start().props.accessibilityLabel).toContain('PlanSheet:date');
        expect(screen.getByTestId('rhythm-ahead-1').props.accessibilityLabel).toContain('dayNumber');
        const picker = () => screen.UNSAFE_getByType(DatePickerModal).props;
        await act(async () => { picker().onConfirm(new Date()); });
        expect(plan()?.rhythmFrom).toEqual({ date: toLocalISODate(new Date()), dayId: 'Push' });
        expect(start().props.accessibilityLabel).toContain('PlanSheet:today');
        await act(async () => { picker().onConfirm(addDays(new Date(), 3)); });
        expect(plan()?.rhythmFrom).toMatchObject({ dayId: 'Push', isStart: true });
        await press('rhythm-3');
        expect(title()).toHaveTextContent('Legs');
    });

    it('sets the rest days where the trainings of a day are chosen', async () => {
        await show([rhythm], { step: 'flow' });
        await press('rhythm-day-1');
        await press('rest-more');
        await press('rest-more');
        expect(screen.getByTestId('rest-count')).toHaveTextContent('2');
        // The rest leads to its day too.
        await press('rhythm-day-1');
        await press('rhythm-rest-2');
        await press('rest-less');
        expect(plan()?.days.map(({ restAfter }) => restAfter ?? 0)).toEqual([2, 0, 0]);
        expect(screen.queryByTestId('rhythm-rest-2')).toBeNull();
    });

    it('puts another training on the same day, keeps it open without its first, and moves one with the grip', async () => {
        await show([rhythm], { step: 'flow' });
        await press('rhythm-day-1');
        // A day needs a training: its last one stays.
        await press('unit-1');
        expect(names()).toEqual(['Push', 'Pull', 'Legs']);
        await press('unit-3');
        expect(names()).toEqual(['Push', 'Legs', 'Pull']);
        expect(plan()?.days[1]?.sameDay).toBe(true);
        await press('unit-1');
        expect(names()).toEqual(['Legs', 'Push', 'Pull']);
        expect(plan()?.days.some(({ sameDay }) => sameDay)).toBe(false);
        expect(screen.getByTestId('day-choice')).toBeTruthy();
        await press('rhythm-day-1');
        await act(async () => { fireEvent(screen.getByTestId('rhythm-3-grip'), 'accessibilityAction', { nativeEvent: { actionName: 'moveUp' } }); });
        expect(names()).toEqual(['Legs', 'Pull', 'Push']);
    });

    it('makes a new training as a day at the end, or on a day', async () => {
        await show([rhythm], { step: 'flow' });
        await press('flow-new');
        expect(plan()?.days[3]?.sameDay).toBeFalsy();
        await press('day-done');
        await press('rhythm-day-1');
        await press('unit-new');
        expect(plan()?.days[1]).toMatchObject({ sameDay: true, exercises: [] });
        await press('day-done');
        await press('flow-done');
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});

describe('the introduction', () => {
    it('leads through the first plan up to the muscles, and never comes again', async () => {
        device.intro = null;
        await show([{ ...weekly, days: [] }], { step: 'plan' });
        expect(screen.getByTestId('intro-flow')).toBeTruthy();
        await press('plan-weekdays');
        expect(screen.getByTestId('intro-day')).toBeTruthy();
        await press('weekday-wed');
        expect(screen.getByTestId('intro-exercises')).toBeTruthy();
        expect(device.intro).toBe('begun');
        await press('day-add-exercise');
        expect(screen.queryByTestId('plan-intro')).toBeNull();
        await press('exercise-tile-sport:cardio');
        await press('exercise-cardio-tap');
        await press('exercises-done');
        expect(screen.getByTestId('intro-muscles')).toBeTruthy();
        await press('plan-tab-muscles');
        expect(device.intro).toBe('over');
        await press('plan-tab-flow');
        expect(screen.queryByTestId('plan-intro')).toBeNull();
    });

    it('can be skipped', async () => {
        device.intro = null;
        await show([{ ...weekly, days: [], rhythm: true }], { step: 'flow' });
        expect(screen.getByTestId('intro-create')).toBeTruthy();
        await press('intro-skip');
        expect(screen.queryByTestId('plan-intro')).toBeNull();
        expect(device.intro).toBe('over');
    });

    it('only says what is new to who has a plan', async () => {
        device.intro = null;
        await show([weekly], { step: 'plan' });
        expect(screen.queryByTestId('plan-intro')).toBeNull();
        await press('plan-tab-flow');
        expect(screen.getByTestId('intro-keys')).toBeTruthy();
        expect(screen.queryByTestId('intro-skip')).toBeNull();
        await press('intro-done');
        expect(device.intro).toBe('over');
        expect(screen.queryByTestId('plan-intro')).toBeNull();
    });
});
