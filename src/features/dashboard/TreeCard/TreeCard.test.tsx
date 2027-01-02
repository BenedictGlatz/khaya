import React from 'react';
import type { ReactElement } from 'react';
import { act, fireEvent, render, within } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadDayParts, loadTreeRecords, onTreeChange, waterTree } from '@core/storage';
import type { TreeRecords } from '@core/tree';
import { messageAlert } from '@core/utils/confirmAlert';
import { toLocalISODate } from '@core/utils/dates';
import type { TreeSceneProps } from '@features/tree/TreeScene';
import { ThemeProvider } from '@theme/ThemeContext';
import TreeCard, { TreeTile } from './index';

jest.mock('react-native-safe-area-context', () => ({ ...jest.requireActual('react-native-safe-area-context'), useSafeAreaInsets: () => ({ top: 59, bottom: 34, left: 0, right: 0 }) }));
jest.mock('@core/utils/confirmAlert', () => ({ messageAlert: jest.fn() }));
jest.mock('@features/tree/data/loadTree', () => ({ loadTree: () => Promise.resolve(jest.requireActual('@features/tree/data/moonTree.generated')) }));
// Jest cannot load parts of the app later on: the scene is the real one of Android and iOS, and what it gets is noted.
const mockScene: { props?: TreeSceneProps } = {};
jest.mock('./treePictures', () => {
    const { createElement } = jest.requireActual<typeof React>('react');
    const { default: Scene } = jest.requireActual<{ default: (props: TreeSceneProps) => ReactElement }>('@features/tree/TreeScene');
    return {
        SackPicture: () => null,
        TreeScene: (props: TreeSceneProps) => {
            mockScene.props = props;
            return createElement(Scene, props);
        },
    };
});

const NONE: TreeRecords = { plantings: {}, waterings: {}, points: {} };
const TODAY = toLocalISODate(new Date());
const planted = (earned: number, pouredToday = 0): TreeRecords => ({
    plantings: { phone: { seed: 'moon', plantedAt: '2026-12-01T08:00:00.000Z' } },
    waterings: { a: { date: '2026-12-02', points: 100 }, b: { date: TODAY, points: pouredToday } },
    points: { '2026-12-01': 100, '2026-12-02': earned },
});
const show = async (part: ReactElement, records: TreeRecords) => {
    jest.mocked(loadTreeRecords).mockResolvedValue(records);
    const screen = render(<ThemeProvider>{part}</ThemeProvider>);
    await act(async () => undefined);
    return screen;
};
const onOpen = jest.fn();
const onOpenPoints = jest.fn();
const card = <TreeCard onOpen={onOpen} onOpenPoints={onOpenPoints} />;

describe('the tree on Start (#563, #618)', () => {
    beforeEach(async () => {
        jest.clearAllMocks();
        await AsyncStorage.clear();
        jest.mocked(loadDayParts).mockResolvedValue({ [TODAY]: [{ key: 'steps', points: 31, max: 40 }] });
        // What is poured is read again afterwards, as from the real storage.
        jest.mocked(waterTree).mockImplementation(async (points) => {
            jest.mocked(loadTreeRecords).mockResolvedValue(planted(points, points));
            return true;
        });
    });
    afterEach(() => jest.restoreAllMocks());

    it('leads to the choice of a seed as long as none is planted', async () => {
        const unplanted = await show(card, NONE);
        fireEvent.press(unplanted.getByTestId('tree-card-choose'));
        expect(unplanted.queryByTestId('points-help')).toBeNull();
        expect(onOpen).toHaveBeenCalledTimes(1);
        const tile = await show(<TreeTile onOpen={onOpen} />, NONE);
        fireEvent.press(tile.getByTestId('tree-tile'));
        expect(onOpen).toHaveBeenCalledTimes(2);
        expect(tile.getByText('TreeCard:choose')).toBeTruthy();
    });

    it('waters with all waiting points at a tap, and opens nothing', async () => {
        const screen = await show(card, planted(50));
        expect(mockScene.props).toMatchObject({ seed: 'moon', isCard: true, isResting: false, heightCm: 100, todayCm: 0, waitingPoints: 50 });
        await act(async () => { fireEvent.press(screen.getByTestId('tree-tap')); });
        expect(waterTree).toHaveBeenCalledWith(50, expect.any(Date));
        expect(mockScene.props).toMatchObject({ heightCm: 150, todayCm: 50, waitingPoints: 0 });
        expect(onOpen).not.toHaveBeenCalled();
        expect(onOpenPoints).not.toHaveBeenCalled();
    });

    it('counts a double tap once, and a tap without waiting points not at all', async () => {
        const screen = await show(card, planted(50));
        await act(async () => {
            fireEvent.press(screen.getByTestId('tree-tap'));
            fireEvent.press(screen.getByTestId('tree-tap'));
        });
        await act(async () => { fireEvent.press(screen.getByTestId('tree-tap')); });
        expect(waterTree).toHaveBeenCalledTimes(1);
        expect(screen.queryByTestId('tree-waiting')).toBeNull();
    });

    it('says so when a watering could not be stored, and lets the points wait', async () => {
        jest.mocked(waterTree).mockResolvedValueOnce(false);
        const screen = await show(card, planted(50));
        await act(async () => { fireEvent.press(screen.getByTestId('tree-tap')); });
        expect(messageAlert).toHaveBeenCalledWith('common:error', 'TreeScreen:errorSave', 'warning');
        expect(mockScene.props).toMatchObject({ heightCm: 100, waitingPoints: 50 });
    });

    it('rests while another page is shown', async () => {
        jest.spyOn(jest.requireMock<{ useIsFocused: () => boolean }>('@react-navigation/native'), 'useIsFocused').mockReturnValue(false);
        await show(card, planted(50));
        expect(mockScene.props?.isResting).toBe(true);
    });

    it('follows the points that come in', async () => {
        await show(card, planted(40));
        jest.mocked(loadTreeRecords).mockResolvedValue(planted(70));
        await act(async () => { jest.mocked(onTreeChange).mock.calls.at(-1)?.[0](); });
        expect(mockScene.props?.waitingPoints).toBe(70);
    });

    it('opens the points from its heading, and explains them beside the tree, not in its tap area', async () => {
        const screen = await show(card, planted(50));
        fireEvent.press(screen.getByTestId('tree-card-points'));
        expect(onOpenPoints).toHaveBeenCalledTimes(1);
        expect(within(screen.getByTestId('tree-tap')).queryByTestId('points-help')).toBeNull();
        fireEvent.press(screen.getByTestId('points-help'));
        expect(waterTree).not.toHaveBeenCalled();
    });

    it('is a tile with the height and the waiting points or the stage, and leads to the tree', async () => {
        const tile = await show(<TreeTile onOpen={onOpen} />, planted(0));
        expect(tile.getByText('TreeScene:sprout')).toBeTruthy();
        tile.unmount();
        const waiting = await show(<TreeTile onOpen={onOpen} />, planted(40));
        expect(waiting.getByText('TreeCard:waiting')).toBeTruthy();
        fireEvent.press(waiting.getByTestId('tree-tile'));
        expect(onOpen).toHaveBeenCalledTimes(1);
    });
});
