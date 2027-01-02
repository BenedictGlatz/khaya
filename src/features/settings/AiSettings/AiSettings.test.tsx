import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { fetchModels, testAccess } from '@core/ai';
import type { AiModel } from '@core/ai';
import { NO_AI_SETTINGS, clearAiConversation, loadAiSettings, saveAiSettings } from '@core/storage';
import type { AiAccess } from '@core/storage';
import { confirmAlert } from '@core/utils/confirmAlert';
import { ThemeProvider } from '@theme/ThemeContext';
import AiSettings from './AiSettings';

jest.mock('@core/ai', () => ({ ...jest.requireActual('@core/ai'), fetchModels: jest.fn(), testAccess: jest.fn() }));
jest.mock('@core/utils/confirmAlert', () => ({ confirmAlert: jest.fn() }));

const MODEL: AiModel = { id: 'm', name: 'Model M', readsPhotos: true, callsTools: true, writesText: true, hears: false, price: { input: 0.3, output: 1.2 } };
const KEY = 'sk-abcdefgh4f2a';
const show = async (near: Partial<AiAccess> = {}) => {
    jest.mocked(loadAiSettings).mockResolvedValue({ ...NO_AI_SETTINGS, access: { ...NO_AI_SETTINGS.access, near: { ...NO_AI_SETTINGS.access.near, ...near } } });
    const screen = render(<ThemeProvider><AiSettings /></ThemeProvider>);
    await act(async () => { await Promise.resolve(); });
    return screen;
};
const saved = () => jest.mocked(saveAiSettings).mock.lastCall?.[0];

describe('AiSettings (#559)', () => {
    beforeEach(() => {
        jest.mocked(saveAiSettings).mockClear();
        jest.mocked(testAccess).mockReset().mockResolvedValue({ ok: true, value: [MODEL] });
        jest.mocked(fetchModels).mockReset().mockResolvedValue({ ok: true, value: [MODEL] });
    });

    it('keeps and tests a new key, and then shows only its end', async () => {
        const screen = await show();
        expect(screen.queryByTestId('ai-remove')).toBeNull();
        fireEvent.changeText(screen.getByTestId('ai-key'), ` ${KEY} `);
        await act(async () => { fireEvent.press(screen.getByTestId('ai-test')); });
        expect(saved()?.access.near.key).toBe(KEY);
        expect(screen.getByText('AiSettings:works')).toBeTruthy();
        expect(screen.getByText(/4f2a$/)).toBeTruthy();
        expect(JSON.stringify(screen.toJSON())).not.toContain(KEY);
    });

    it('says what is wrong with a key', async () => {
        jest.mocked(testAccess).mockResolvedValue({ ok: false, problem: 'key' });
        const screen = await show({ key: KEY });
        await act(async () => { fireEvent.press(screen.getByTestId('ai-test')); });
        expect(screen.getByText('AiSettings:problemKey')).toBeTruthy();
    });

    it('chooses a model for the chat and one for the pictures', async () => {
        const screen = await show({ key: KEY });
        await act(async () => { fireEvent.press(screen.getByTestId('ai-choose-chat')); });
        fireEvent.press(screen.getByTestId('ai-model-m'));
        expect(saved()?.access.near).toMatchObject({ chatModel: 'm', imageModel: null });
        await act(async () => { fireEvent.press(screen.getByTestId('ai-choose-images')); });
        expect(screen.getByTestId('ai-model-chat')).toBeTruthy();
    });

    it('keeps the keys of the providers apart', async () => {
        const screen = await show({ key: KEY });
        fireEvent.press(screen.getByTestId('ai-provider-other'));
        expect(screen.queryByTestId('ai-key-stored')).toBeNull();
        fireEvent.changeText(screen.getByTestId('ai-address'), 'https://ai.example.com/v1');
        expect(saved()).toMatchObject({ provider: 'other', access: { near: { key: KEY }, other: { address: 'https://ai.example.com/v1', key: '' } } });
    });

    it('takes the chameleon off the bar and back', async () => {
        const screen = await show({ key: KEY });
        fireEvent(screen.getByTestId('ai-show'), 'valueChange', false);
        if (!saved()) fireEvent.press(screen.getByTestId('ai-show'));
        expect(saved()).toMatchObject({ isHidden: true, access: { near: { key: KEY } } });
    });

    it('removes the key after asking', async () => {
        const screen = await show({ key: KEY, chatModel: 'm' });
        fireEvent.press(screen.getByTestId('ai-remove'));
        expect(saved()).toBeUndefined();
        act(() => jest.mocked(confirmAlert).mock.lastCall?.[2]());
        expect(saved()?.access.near).toMatchObject({ key: '', chatModel: null });
        // What was said goes with it (ADR 0095).
        expect(clearAiConversation).toHaveBeenCalledTimes(1);
    });
});
