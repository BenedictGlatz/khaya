import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { loadTreeRecords, waterTree } from '@core/storage';
import type { TreeRecords } from '@core/tree';
import { messageAlert } from '@core/utils/confirmAlert';
import type { RootScreenProps } from '@navigation/types';
import { ThemeProvider } from '@theme/ThemeContext';
import type { SeedChoiceProps } from '../SeedChoice';
import type { TreeSceneProps } from '../TreeScene';
import TreeScreen from './TreeScreen';

jest.mock('react-native-safe-area-context', () => ({ ...jest.requireActual('react-native-safe-area-context'), useSafeAreaInsets: () => ({ top: 59, bottom: 34, left: 0, right: 0 }) }));
jest.mock('@core/utils/confirmAlert', () => ({ messageAlert: jest.fn() }));
// The two scenes have tests of their own; here it is about what the page gives them.
const mockScenes: { tree?: TreeSceneProps; choice?: SeedChoiceProps } = {};
jest.mock('../TreeScene', () => ({ __esModule: true, default: (props: TreeSceneProps) => { mockScenes.tree = props; return null; } }));
jest.mock('../SeedChoice', () => ({ __esModule: true, default: (props: SeedChoiceProps) => { mockScenes.choice = props; return null; } }));

const load = loadTreeRecords as jest.MockedFunction<typeof loadTreeRecords>;
const PLANTED: TreeRecords = { plantings: { a: { seed: 'lantern', plantedAt: '2027-01-01' } }, waterings: { a: { date: '2027-01-01', points: 80 } }, points: { '2027-01-01': 100 } };
const EMPTY: TreeRecords = { plantings: {}, waterings: {}, points: {} };
const navigation = { goBack: jest.fn(), replace: jest.fn() };

const renderScreen = async () => {
    const screen = render(
        <SafeAreaInsetsContext.Provider value={{ top: 59, bottom: 34, left: 0, right: 0 }}>
            <ThemeProvider><TreeScreen {...({ navigation } as unknown as RootScreenProps<'Tree'>)} /></ThemeProvider>
        </SafeAreaInsetsContext.Provider>,
    );
    await act(async () => undefined);
    return screen;
};

describe('TreeScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockScenes.tree = undefined;
        mockScenes.choice = undefined;
    });

    it('shows the planted tree and leaves room for the bar', async () => {
        load.mockResolvedValue(PLANTED);
        await renderScreen();
        expect(mockScenes.tree).toMatchObject({ seed: 'lantern', heightCm: 80, waitingPoints: 20, shownCm: 80, bottomSpace: 134 });
        expect(mockScenes.choice).toBeUndefined();
    });

    it('offers the seeds without a tree, and shows it once its seed has fallen', async () => {
        load.mockResolvedValue(EMPTY);
        await renderScreen();
        expect(mockScenes.choice).toMatchObject({ top: 59, bottomSpace: 134, isTreeReady: false });
        load.mockResolvedValue({ ...PLANTED, waterings: {} });
        await act(async () => { expect(await mockScenes.choice?.onPlant('lantern')).toBe(true); });
        expect(mockScenes.tree).toBeUndefined();
        act(() => mockScenes.choice?.onFallen());
        expect(mockScenes.tree).toMatchObject({ seed: 'lantern', heightCm: 0 });
        act(() => mockScenes.tree?.onShown?.(0));
        expect(mockScenes.choice?.isTreeReady).toBe(true);
    });

    it('says so when a watering could not be stored', async () => {
        load.mockResolvedValue(PLANTED);
        (waterTree as jest.MockedFunction<typeof waterTree>).mockResolvedValueOnce(false);
        await renderScreen();
        await act(async () => mockScenes.tree?.onWater(20));
        expect(messageAlert).toHaveBeenCalledWith('common:error', 'TreeScreen:errorSave', 'warning');
        expect(mockScenes.tree).toMatchObject({ heightCm: 80, waitingPoints: 20 });
    });

    it('never offers to plant when the tree cannot be read', async () => {
        load.mockResolvedValue(null);
        const { getByTestId } = await renderScreen();
        expect(mockScenes.choice).toBeUndefined();
        fireEvent.press(getByTestId('tree-unreadable'));
        expect(navigation.replace).toHaveBeenCalledWith('Tree');
    });
});
