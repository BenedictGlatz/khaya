import React from 'react';
import type { ReactElement } from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { loadWeightHistory } from '@core/storage';
import { ActivityTile, CaffeineTile, StressTile, TodayTile, WaterTile, WeightTile } from './index';

const renderTile = (tile: ReactElement) => render(<ThemeProvider>{tile}</ThemeProvider>);

describe('the small tiles of Start', () => {
    it('adds a glass with the water tile\'s button, and opens the settings with the tile', () => {
        const onAddGlass = jest.fn();
        const onPress = jest.fn();
        const { getByTestId } = renderTile(<WaterTile glasses={3} goal={8} onAddGlass={onAddGlass} onPress={onPress} />);
        fireEvent.press(getByTestId('water-tile-add'));
        expect(onAddGlass).toHaveBeenCalledTimes(1);
        expect(onPress).not.toHaveBeenCalled();
        fireEvent.press(getByTestId('water-tile'));
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('names today\'s stress, or asks for it', () => {
        expect(renderTile(<StressTile level={4} onPress={jest.fn()} />).getByText('StressScale:level_4')).toBeTruthy();
        expect(renderTile(<StressTile level={null} onPress={jest.fn()} />).getByText('CompactCards:rate')).toBeTruthy();
    });

    it('shows the caffeine left and the bedtime, or that it is low enough (#332)', () => {
        const waiting = renderTile(<CaffeineTile mgInBody={72.6} bedtime={new Date()} onPress={jest.fn()} />);
        expect(waiting.getByText('CompactCards:bedFrom')).toBeTruthy();
        expect(renderTile(<CaffeineTile mgInBody={0} bedtime={null} onPress={jest.fn()} />).getByText('CompactCards:bedAnyTime')).toBeTruthy();
    });

    it('shows the rounded calories', () => {
        expect(renderTile(<TodayTile calories={812.4} target={2100} onPress={jest.fn()} />).getByText('812')).toBeTruthy();
    });

    it('shows the latest weigh-in and that it changed', async () => {
        jest.mocked(loadWeightHistory).mockResolvedValue({ '2026-12-20': { weight: 80.4, timestamp: '' }, '2026-12-21': { weight: 80, timestamp: '' } });
        const { findByText, getByText } = renderTile(<WeightTile initialWeight={0} onPress={jest.fn()} />);
        expect(await findByText('80 common:kg')).toBeTruthy();
        expect(getByText('CompactCards:change')).toBeTruthy();
    });

    it('shows the strenuous hours or the kind of day, and what a change does (#420)', () => {
        const usual = {
            hours: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 },
            type: null, changed: false, calorieChange: 0, setType: jest.fn(), setHours: jest.fn(), reset: jest.fn(),
        };
        expect(renderTile(<ActivityTile activity={usual} onPress={jest.fn()} />).getByText('CompactCards:strenuous')).toBeTruthy();
        const changed = renderTile(<ActivityTile activity={{ ...usual, type: 'rest', changed: true, calorieChange: -200 }} onPress={jest.fn()} />);
        expect(changed.getByText('ActivityCard:rest')).toBeTruthy();
        expect(changed.getByText('CompactCards:kcalToday')).toBeTruthy();
        expect(renderTile(<ActivityTile activity={null} onPress={jest.fn()} />).getByText('CompactCards:noActivity')).toBeTruthy();
    });
});
