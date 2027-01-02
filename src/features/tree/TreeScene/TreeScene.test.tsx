import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { data, pictures } from '../data/moonTree.generated';
import { loadTree } from '../data/loadTree';
import type { TreeSceneHandle, TreeSceneProps } from './TreeScene.types';
import TreeScene from './TreeScene';

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
// Jest cannot load parts of the app later on, as Metro does: the tree is handed over instead.
jest.mock('../data/loadTree', () => ({ loadTree: jest.fn() }));
const load = loadTree as jest.MockedFunction<typeof loadTree>;

const PROPS: TreeSceneProps = { seed: 'moon', heightCm: 480, todayCm: 0, waitingPoints: 0, onWater: () => undefined };
const layout = { nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 700 } } };

// Renders the scene and lets the tree arrive.
const renderScene = async (props: Partial<TreeSceneProps> = {}) => {
    const scene = render(<TreeScene {...PROPS} {...props} />);
    await act(async () => undefined);
    // The height comes a moment after the tree.
    if (!('clock' in setTimeout)) await act(() => new Promise((resolve) => { setTimeout(resolve, 0); }));
    return scene;
};

describe('TreeScene on Android and native iOS', () => {
    beforeEach(() => {
        load.mockClear();
        load.mockResolvedValue({ data, pictures });
    });
    afterEach(() => jest.useRealTimers());

    it('shows the picture of the stage and the height', async () => {
        const { getByTestId, UNSAFE_root } = await renderScene();
        fireEvent(getByTestId('tree-tap'), 'layout', layout);
        expect(getByTestId('tree-metres')).toHaveTextContent('TreeScene:metres');
        // The sprout under the moon: its sky is a drawing, land and tree are pictures.
        expect(UNSAFE_root.findAllByProps({ testID: 'SvgXml' }).length).toBeGreaterThan(0);
    });

    it('pours all waiting points at a tap', async () => {
        const onWater = jest.fn();
        const { getByTestId } = await renderScene({ waitingPoints: 15, onWater });
        fireEvent.press(getByTestId('tree-tap'));
        expect(onWater).toHaveBeenCalledWith(15);
    });

    it('grows by itself from the height last seen, and names a new stage for a moment', async () => {
        jest.useFakeTimers();
        const onShown = jest.fn();
        const { getByTestId, queryByTestId } = await renderScene({ heightCm: 530, shownCm: 480, onShown });
        expect(onShown).not.toHaveBeenCalled();
        act(() => { jest.advanceTimersByTime(1200); });
        expect(onShown).toHaveBeenCalledWith(530);
        expect(getByTestId('tree-title')).toHaveTextContent('TreeScene:seedling');
        act(() => { jest.advanceTimersByTime(3000); });
        expect(queryByTestId('tree-title')).toBeNull();
    });

    it('lets new growth wait while its page is not the shown one (#618)', async () => {
        jest.useFakeTimers();
        const onShown = jest.fn();
        const grown = { ...PROPS, heightCm: 530, shownCm: 480, onShown };
        const { rerender } = await renderScene({ ...grown, isResting: true });
        act(() => { jest.advanceTimersByTime(5000); });
        expect(onShown).not.toHaveBeenCalled();
        rerender(<TreeScene {...grown} />);
        act(() => { jest.advanceTimersByTime(1200); });
        expect(onShown).toHaveBeenCalledWith(530);
    });

    it('does nothing to the points when none wait', async () => {
        const onWater = jest.fn();
        const { getByTestId } = await renderScene({ onWater });
        fireEvent.press(getByTestId('tree-tap'));
        expect(onWater).not.toHaveBeenCalled();
    });

    it('says when the tree cannot be loaded, and tries again at a tap', async () => {
        load.mockRejectedValueOnce(new Error('offline'));
        const { findByTestId } = await renderScene();
        fireEvent.press(await findByTestId('tree-retry'));
        expect(await findByTestId('tree-tap')).toBeTruthy();
        expect(load).toHaveBeenCalledTimes(2);
    });

    it('can be watered by the page', async () => {
        const onWater = jest.fn();
        const ref = React.createRef<TreeSceneHandle>();
        await renderScene({ waitingPoints: 20, onWater, ref });
        act(() => ref.current?.water());
        expect(onWater).toHaveBeenCalledWith(20);
    });
});
