import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import type { RenderAPI } from '@testing-library/react-native';
import { readTodaysScore } from '@core/dayPoints';
import { dayScore } from '@core/score';
import type { DayScoreInput } from '@core/score';
import { goodDay } from '@core/score/scoreExamples.test-helper';
import { onDayChange } from '@core/storage';
import i18n from '@i18n/i18n';
import { ThemeProvider } from '@theme/ThemeContext';
import PointsHelp from './PointsHelp';
import { pyramidDay } from './pyramidDay';
import { bonusWords, drawerRows, foundationBlocks, lossText } from './pyramidWords';
import type { Say } from './pyramidWords';
import strings from './PointsPyramid.i18n';

jest.mock('@core/dayPoints', () => ({ readTodaysScore: jest.fn() }));

const scoreOf = (change: Partial<DayScoreInput> = {}) => {
    const input = { ...goodDay(), ...change };
    return { input, score: dayScore(input) };
};
const open = async (change: Partial<DayScoreInput> = {}): Promise<RenderAPI> => {
    jest.mocked(readTodaysScore).mockResolvedValue(scoreOf(change));
    const screen = render(<ThemeProvider><PointsHelp place="picture" /></ThemeProvider>);
    await act(async () => undefined);
    await act(async () => { fireEvent.press(screen.getByTestId('points-help')); });
    return screen;
};

describe('the sheet with the points pyramid (#623)', () => {
    it('opens from the question mark, and reads the day only then', async () => {
        jest.mocked(readTodaysScore).mockClear();
        const screen = render(<ThemeProvider><PointsHelp place="header" /></ThemeProvider>);
        await act(async () => undefined);
        expect(readTodaysScore).not.toHaveBeenCalled();
        expect(screen.getByTestId('points-help').props.accessibilityLabel).toBe('PointsPyramid:help');
        screen.unmount();
        const opened = await open();
        expect(opened.getByTestId('pyramid-total')).toHaveTextContent('100');
        expect(opened.queryByTestId('pyramid-note')).toBeNull();
        expect(opened.getByTestId('pyramid-movement').props.accessibilityLabel).toBe('PointsPyramid:movement, PointsPyramid:ofMax');
    });

    it('opens one layer at a time, and closes it again', async () => {
        jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
        jest.useFakeTimers();
        const screen = await open();
        const press = (key: string): void => {
            fireEvent.press(screen.getByTestId(`pyramid-${key}`));
            act(() => { jest.runOnlyPendingTimers(); });
        };
        expect(screen.queryByTestId('pyramid-row-steps')).toBeNull();
        press('movement');
        expect(screen.getByTestId('pyramid-row-steps')).toBeTruthy();
        press('food');
        expect(screen.queryByTestId('pyramid-row-steps')).toBeNull();
        expect(screen.getByTestId('pyramid-row-energy')).toBeTruthy();
        press('food');
        expect(screen.queryByTestId('pyramid-row-energy')).toBeNull();
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('follows the day while it is open', async () => {
        const screen = await open({ water: { glasses: 3, goal: 10 } });
        expect(screen.getByTestId('pyramid-note')).toHaveTextContent('PointsPyramid:lossWater');
        jest.mocked(readTodaysScore).mockResolvedValue(scoreOf());
        await act(async () => { jest.mocked(onDayChange).mock.calls.at(-1)?.[0](); });
        expect(screen.queryByTestId('pyramid-note')).toBeNull();
        expect(screen.getByTestId('pyramid-total')).toHaveTextContent('100');
    });

    it('leaves out the layers that are not counted', async () => {
        const screen = await open({ contacts: null, nights: null });
        expect(screen.queryByTestId('pyramid-contacts')).toBeNull();
        expect(screen.queryByTestId('pyramid-sleep')).toBeNull();
        expect(screen.getByTestId('pyramid-food')).toBeTruthy();
    });
});

describe('the words of the pyramid', () => {
    // The real texts, with the values put in: the mock of react-i18next only gives keys.
    const say: Say = (key, options) => i18n.t(key, { ...options, ns: strings.namespace, lng: 'de' });
    const dayOf = (change: Partial<DayScoreInput> = {}) => pyramidDay(scoreOf(change));
    const few = { glasses: 3, goal: 10 };

    it('says per cause what is missing', () => {
        const textOf = (change: Partial<DayScoreInput>): string | null => lossText(say, 'de', dayOf(change));
        expect(textOf({})).toBeNull();
        expect(textOf({ water: few })).toBe('Noch 0,75 l Wasser, dann zählen alle Punkte.');
        expect(textOf({ alcoholFactor: 0.5 })).toBe('Wegen Alkohol zählen nur 50 % der Punkte.');
        expect(textOf({ water: few, alcoholFactor: 0.5 })).toBe('Noch 0,75 l Wasser. Der Alkohol lässt 50 %.');
        expect(textOf({ alcoholFactor: 0 })).toBe('Wegen Alkohol zählen heute keine Punkte.');
        expect(textOf({ hasSmoked: true })).toBe('Heute geraucht, deshalb zählen keine Punkte.');
        expect(textOf({ hasEntries: false })).toBe('Noch kein Eintrag: Höchstens 20 Punkte zählen.');
    });

    it('says how each block of the foundation stands', () => {
        const notesOf = (change: Partial<DayScoreInput>): string[] => foundationBlocks(say, 'de', dayOf(change)).map(({ note }) => note);
        expect(notesOf({ water: few })).toEqual(['heute', 'wenig', '0,75 von 1,5 l']);
        expect(notesOf({ hasSmoked: true, alcoholFactor: 0.5, water: null })).toEqual(['heute nicht', '50 % zählen', 'erreicht']);
        expect(notesOf({ alcoholFactor: 0, water: { glasses: null, goal: 10 } })).toEqual(['heute', 'zu viel', 'nicht gezählt']);
        expect(notesOf({ assumed: { steps: false, water: true } })[2]).toBe('erreicht');
    });

    it('says what stands behind steps, water and contacts', () => {
        const rowsOf = (index: number, change: Partial<DayScoreInput> = {}): (string | undefined)[][] => {
            const day = dayOf(change);
            const layer = day.layers[index];
            return layer ? drawerRows(say, 'de', day, layer).map(({ name, note, value }) => [name, note, value]) : [];
        };
        expect(rowsOf(3)[1]).toEqual(['Schritte', '9.000 von 8.000', '15 von 15']);
        expect(rowsOf(3, { assumed: { steps: true, water: true } })[1]?.[1]).toBe('von selbst');
        expect(rowsOf(2)[1]).toEqual(['Wasser', '2,5 von 2,5 l', '3 von 3']);
        expect(rowsOf(0)).toEqual([['Freunde oder Familie', undefined, 'ja']]);
        expect(rowsOf(0, { contacts: 0 })[0]?.[2]).toBe('nein');
    });

    it('says what a sauna gave or could give, and nothing where nothing was left to fill', () => {
        expect(bonusWords(say, dayOf()).figure).toBe('bis +5');
        expect(bonusWords(say, dayOf({ hasSauna: true, contacts: 0 }))).toEqual({ figure: '+5', label: 'Bonus, Sauna: 5 von 5' });
        expect(bonusWords(say, dayOf({ hasSauna: true })).figure).toBeNull();
    });
});
