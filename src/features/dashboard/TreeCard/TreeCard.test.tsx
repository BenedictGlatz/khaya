import React from 'react';
import type { ReactElement } from 'react';
import { act, fireEvent, render, within } from '@testing-library/react-native';
import { loadDayParts, loadTreeRecords, onTreeChange } from '@core/storage';
import type { TreeRecords } from '@core/tree';
import { toLocalISODate } from '@core/utils/dates';
import { ThemeProvider } from '@theme/ThemeContext';
import TreeCard, { TreeTile } from './index';

jest.mock('./treePictures', () => ({ TreeWindow: () => null, SackPicture: () => null }));

const NONE: TreeRecords = { plantings: {}, waterings: {}, points: {} };
const planted = (earned: number): TreeRecords => ({
    plantings: { phone: { seed: 'moon', plantedAt: '2026-12-01T08:00:00.000Z' } },
    waterings: { a: { date: '2026-12-02', points: 100 } },
    points: { '2026-12-01': 100, '2026-12-02': earned },
});
const show = async (part: ReactElement, records: TreeRecords) => {
    jest.mocked(loadTreeRecords).mockResolvedValue(records);
    const screen = render(<ThemeProvider>{part}</ThemeProvider>);
    await act(async () => undefined);
    return screen;
};

describe('the tree on Start (#563)', () => {
    const onOpenPoints = jest.fn();

    it('leads to the choice of a seed as long as none is planted', async () => {
        const onOpen = jest.fn();
        const card = await show(<TreeCard onOpen={onOpen} onOpenPoints={onOpenPoints} />, NONE);
        fireEvent.press(card.getByTestId('tree-card-choose'));
        expect(card.queryByTestId('points-help')).toBeNull();
        expect(onOpen).toHaveBeenCalledTimes(1);
        const tile = await show(<TreeTile onOpen={onOpen} onOpenPoints={onOpenPoints} />, NONE);
        fireEvent.press(tile.getByTestId('tree-tile'));
        expect(onOpen).toHaveBeenCalledTimes(2);
        expect(tile.getByText('TreeCard:choose')).toBeTruthy();
    });

    it('shows the tree and the points that wait, and follows them', async () => {
        const onOpen = jest.fn();
        const card = await show(<TreeCard onOpen={onOpen} onOpenPoints={onOpenPoints} />, planted(40));
        expect(card.getByTestId('tree-card-waiting')).toBeTruthy();
        fireEvent.press(card.getByTestId('tree-card-water'));
        expect(onOpen).toHaveBeenCalledTimes(1);
        fireEvent.press(card.getByTestId('tree-card-open'));
        fireEvent.press(card.getByTestId('tree-card-points'));
        expect(onOpenPoints).toHaveBeenCalledTimes(2);
        jest.mocked(loadTreeRecords).mockResolvedValue(planted(0));
        await act(async () => { jest.mocked(onTreeChange).mock.calls.at(-1)?.[0](); });
        expect(card.queryByTestId('tree-card-waiting')).toBeNull();
        expect(card.getByTestId('tree-card-metres')).toBeTruthy();
    });

    it('says where the points of today come from and where most is open', async () => {
        jest.mocked(loadDayParts).mockResolvedValue({ [toLocalISODate(new Date())]: [{ key: 'steps', points: 31, max: 40 }, { key: 'food', points: 0, max: 25 }] });
        const card = await show(<TreeCard onOpen={jest.fn()} onOpenPoints={onOpenPoints} />, planted(0));
        expect(card.getByText('31/40')).toBeTruthy();
        expect(card.getByText('0/25')).toBeTruthy();
        expect(card.getByTestId('points-open')).toHaveTextContent('PointParts:mostOpen');
        // The question mark is a button beside the picture's, not one in it (#623).
        expect(within(card.getByTestId('tree-card-open')).queryByTestId('points-help')).toBeNull();
        expect(card.getByTestId('points-help')).toBeTruthy();
        jest.mocked(loadDayParts).mockResolvedValue({});
    });

    it('says the stage on the tile while nothing waits', async () => {
        const tile = await show(<TreeTile onOpen={jest.fn()} onOpenPoints={onOpenPoints} />, planted(0));
        expect(tile.getByText('TreeScene:sprout')).toBeTruthy();
        tile.unmount();
        expect((await show(<TreeTile onOpen={jest.fn()} onOpenPoints={onOpenPoints} />, planted(40))).getByText('TreeCard:waiting')).toBeTruthy();
    });
});
