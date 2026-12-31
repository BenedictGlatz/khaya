import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { data, pictures } from '../data/moonTree.generated';
import { loadTree } from '../data/loadTree';
import SeedChoice from './SeedChoice';
import type { SeedChoiceProps } from './SeedChoice';

jest.mock('../data/loadTree', () => ({ loadTree: jest.fn() }));
const load = loadTree as jest.MockedFunction<typeof loadTree>;

const renderChoice = async (props: Partial<SeedChoiceProps> = {}) => {
    const all: SeedChoiceProps = { bottomSpace: 92, top: 0, isTreeReady: true, onPlant: async () => true, onFallen: jest.fn(), onDone: jest.fn(), ...props };
    const screen = render(<ThemeProvider><SeedChoice {...all} /></ThemeProvider>);
    await act(async () => { jest.advanceTimersByTime(0); });
    fireEvent(screen.getByTestId('seed-choice'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 844 } } });
    return { ...screen, props: all };
};
// In steps, since what a finished movement sets off begins only after the step.
const pass = async (milliseconds: number): Promise<void> => {
    for (let passed = 0; passed < milliseconds; passed += 100) await act(async () => { await jest.advanceTimersByTimeAsync(100); });
};

describe('SeedChoice', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        load.mockResolvedValue({ data, pictures });
        // With less motion there is nothing to wait for but the fades.
        jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    });
    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('shows no seed before the sack is opened', async () => {
        const { getByTestId, queryByTestId } = await renderChoice();
        expect(queryByTestId('seed-moon')).toBeNull();
        fireEvent.press(getByTestId('seed-sack'));
        await pass(400);
        for (const seed of ['moon', 'curl', 'lantern']) expect(getByTestId(`seed-${seed}`)).toBeTruthy();
        // The empty sack is gone, for a finger and a screen reader too.
        expect(queryByTestId('seed-sack')).toBeNull();
    });

    it('lets one look at all seeds and plants only the last', async () => {
        const onPlant = jest.fn(async () => true);
        const { getByTestId, props } = await renderChoice({ onPlant });
        fireEvent.press(getByTestId('seed-sack'));
        await pass(400);
        fireEvent.press(getByTestId('seed-curl'));
        await pass(100);
        expect(getByTestId('seed-name')).toHaveTextContent('TreeScene:curl');
        fireEvent.press(getByTestId('look-moon'));
        await pass(100);
        expect(getByTestId('seed-name')).toHaveTextContent('TreeScene:moon');
        expect(onPlant).not.toHaveBeenCalled();
        fireEvent.press(getByTestId('plant-seed'));
        // Impatient taps plant nothing more.
        fireEvent.press(getByTestId('plant-seed'));
        await pass(2000);
        expect(onPlant).toHaveBeenCalledTimes(1);
        expect(onPlant).toHaveBeenCalledWith('moon');
        expect(props.onFallen).toHaveBeenCalled();
        expect(props.onDone).toHaveBeenCalled();
    });

    it('comes back to the seed when planting could not be stored', async () => {
        const { getByTestId, props } = await renderChoice({ onPlant: async () => false });
        fireEvent.press(getByTestId('seed-sack'));
        await pass(400);
        fireEvent.press(getByTestId('seed-lantern'));
        await pass(100);
        fireEvent.press(getByTestId('plant-seed'));
        await pass(3000);
        expect(getByTestId('plant-seed')).toBeTruthy();
        expect(props.onDone).not.toHaveBeenCalled();
    });

    it('plants without the fall when the tree cannot be loaded', async () => {
        load.mockRejectedValue(new Error('offline'));
        const onPlant = jest.fn(async () => true);
        const { getByTestId, props } = await renderChoice({ onPlant });
        fireEvent.press(getByTestId('seed-sack'));
        await pass(400);
        fireEvent.press(getByTestId('seed-lantern'));
        await pass(100);
        fireEvent.press(getByTestId('plant-seed'));
        await pass(100);
        expect(onPlant).toHaveBeenCalledWith('lantern');
        expect(props.onDone).toHaveBeenCalled();
    });
});
