import { useEffect, useRef, useState } from 'react';
import { fetchModels, testAccess } from '@core/ai';
import type { AiModel, AiProblem } from '@core/ai';
import { NO_AI_SETTINGS, clearAiConversation, loadAiSettings, saveAiSettings } from '@core/storage';
import type { AiAccess, AiProvider, AiSettings } from '@core/storage';

/** How the test of the key went: not run, running, passed, or what is wrong. */
export type KeyTest = 'none' | 'running' | 'works' | AiProblem;

/** What the page with the settings of the AI chat shows and does. */
export interface AiSettingsState {
    provider: AiProvider;
    /** What is kept for the provider shown. */
    access: AiAccess;
    keyTest: KeyTest;
    /** What the provider said about it, in its own words; '' without any. */
    keyDetail: string;
    /** The provider's models, or null before they are loaded. */
    models: readonly AiModel[] | null;
    /** Why the models could not be loaded. */
    modelsProblem: AiProblem | null;
    /** Whether the chameleon sits on the bottom bar. */
    isShown: boolean;
    show: (isShown: boolean) => void;
    chooseProvider: (provider: AiProvider) => void;
    /** Keeps changes for the provider shown. */
    change: (changes: Partial<AiAccess>) => void;
    /** Tests the key, after keeping the changes given. */
    test: (changes?: Partial<AiAccess>) => Promise<void>;
    loadModels: () => Promise<void>;
}

/**
 * The settings of the AI chat on this device (#559): loads and keeps them, tests the key and loads the models.
 * @returns The state and its actions
 */
export const useAiSettings = (): AiSettingsState => {
    const [settings, setSettings] = useState<AiSettings>(NO_AI_SETTINGS);
    const [keyTest, setKeyTest] = useState<KeyTest>('none');
    const [keyDetail, setKeyDetail] = useState('');
    const [models, setModels] = useState<readonly AiModel[] | null>(null);
    const [modelsProblem, setModelsProblem] = useState<AiProblem | null>(null);
    // The newest settings, for actions that run right after each other.
    const latest = useRef(settings);
    // Counts what makes a running request pointless: another provider, address or key.
    const round = useRef(0);

    useEffect(() => {
        let active = true;
        void loadAiSettings().then(stored => {
            if (!active) return;
            latest.current = stored;
            setSettings(stored);
        });
        return () => { active = false; };
    }, []);

    const keep = (next: AiSettings): void => {
        latest.current = next;
        setSettings(next);
        void saveAiSettings(next);
    };

    const forgetAnswers = (): void => {
        round.current++;
        setKeyTest('none');
        setModels(null);
        setModelsProblem(null);
    };

    const chooseProvider = (provider: AiProvider): void => {
        if (provider === latest.current.provider) return;
        forgetAnswers();
        keep({ ...latest.current, provider });
    };

    const show = (isShown: boolean): void => keep({ ...latest.current, isHidden: !isShown });

    const change = (changes: Partial<AiAccess>): void => {
        const { provider, access } = latest.current;
        const before = access[provider];
        const next = { ...before, ...changes };
        if (next.key !== before.key || next.address !== before.address) forgetAnswers();
        // Without the key nobody goes on with what was said.
        if (before.key && !next.key) void clearAiConversation();
        keep({ ...latest.current, access: { ...access, [provider]: next } });
    };

    const currentAccess = (): AiAccess => latest.current.access[latest.current.provider];

    const test = async (changes: Partial<AiAccess> = {}): Promise<void> => {
        change(changes);
        const mine = ++round.current;
        setKeyTest('running');
        const result = await testAccess(currentAccess());
        if (mine !== round.current) return;
        setKeyTest(result.ok ? 'works' : result.problem);
        setKeyDetail(result.ok ? '' : result.detail ?? '');
        if (result.ok) setModels(result.value);
    };

    const loadModels = async (): Promise<void> => {
        if (models) return;
        const mine = round.current;
        setModelsProblem(null);
        const result = await fetchModels(currentAccess());
        if (mine !== round.current) return;
        if (result.ok) setModels(result.value);
        else setModelsProblem(result.problem);
    };

    return {
        provider: settings.provider, access: settings.access[settings.provider], keyTest, keyDetail, models, modelsProblem, isShown: !settings.isHidden, show, chooseProvider, change, test, loadModels,
    };
};
