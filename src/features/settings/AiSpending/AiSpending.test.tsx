import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { spendingOn } from '@core/ai';
import { NO_AI_SPENDING, loadAiSpending, onAiSpendingChange, updateAiSpending } from '@core/storage';
import type { AiSpending as Spending } from '@core/storage';
import { ThemeProvider } from '@theme/ThemeContext';
import AiSpending from './AiSpending';

const show = async (spending: Partial<Spending> = {}, isUnpriced = false) => {
    jest.mocked(loadAiSpending).mockResolvedValue({ ...spendingOn(NO_AI_SPENDING, new Date()), ...spending });
    const screen = render(<ThemeProvider><AiSpending isUnpriced={isUnpriced} /></ThemeProvider>);
    await act(async () => { await Promise.resolve(); });
    return screen;
};

describe('AiSpending (#613)', () => {
    it('shows what the month cost, and nothing of a month that is over', async () => {
        expect((await show({ dollars: 0.123 })).getByTestId('ai-spent')).toHaveTextContent('AiSpending:about');
        expect((await show({ dollars: 0.001 })).getByTestId('ai-spent')).toHaveTextContent('AiSpending:below');
        expect((await show({ dollars: 5, month: '2020-01' })).getByTestId('ai-spent')).toHaveTextContent(/^\$0$|^0\s\$$/);
    });

    it('says when the provider tells no prices', async () => {
        expect((await show()).queryByTestId('ai-no-prices')).toBeNull();
        expect((await show({}, true)).getByTestId('ai-no-prices')).toBeTruthy();
        const screen = await show({ hasUnpriced: true });
        expect(screen.getByTestId('ai-spent')).toHaveTextContent('AiSpending:unknown');
        expect(screen.getByTestId('ai-no-prices')).toBeTruthy();
    });

    it('sets the limit, and follows a turn that ends meanwhile', async () => {
        const screen = await show();
        expect(screen.getByTestId('ai-limit')).toHaveTextContent('AiSpending:off');
        fireEvent.press(screen.getByTestId('ai-limit-more'));
        expect(jest.mocked(updateAiSpending).mock.lastCall?.[0]({ ...NO_AI_SPENDING, dollars: 3 })).toMatchObject({ limit: 1, dollars: 3 });
        act(() => jest.mocked(onAiSpendingChange).mock.lastCall?.[0]({ ...spendingOn(NO_AI_SPENDING, new Date()), limit: 1, dollars: 2 }));
        expect(screen.getByTestId('ai-limit')).toHaveTextContent(/1/);
        expect(screen.getByTestId('ai-spent')).toHaveTextContent('AiSpending:about');
    });
});
