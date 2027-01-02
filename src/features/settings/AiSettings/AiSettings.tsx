/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { AiModelUse } from '@core/ai';
import { AI_PROVIDERS } from '@core/storage';
import { confirmAlert } from '@core/utils/confirmAlert';
import AiModelSheet from '@features/settings/AiModelSheet';
import DishPictureRun from '@features/settings/DishPictureRun';
import AiSpending from '@features/settings/AiSpending';
import SettingToggleRow from '@features/settings/SettingToggleRow';
import SettingsRow from '@features/settings/SettingsRow';
import { createSettingsStyles, settingsPageStyles } from '@features/settings/settingsStyles';
import { useTranslations } from '@i18n/useTranslations';
import Button from '@shared/Button';
import Card from '@shared/Card';
import InputField from '@shared/InputField';
import SectionHeader from '@shared/SectionHeader';
import SegmentedControl from '@shared/SegmentedControl';
import SettingHint from '@shared/SettingHint';
import { CheckIcon, ChevronRightIcon, TrashIcon, WarningIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FIELD_RADIUS, smallSurface } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import strings from './AiSettings.i18n';
import { useAiSettings } from './useAiSettings';
import type { KeyTest } from './useAiSettings';

const SHOWN_KEY_END = 4;
const KEY_DOTS = '••••••••••••';
const FIELD_HEIGHT = 50;

const PROBLEM_TEXTS = {
    address: 'problemAddress', offline: 'problemOffline', key: 'problemKey', credit: 'problemCredit', busy: 'problemBusy', refused: 'problemRefused',
} as const;

const problemText = (state: KeyTest | null) => (state === null || state === 'none' || state === 'running' || state === 'works' ? null : PROBLEM_TEXTS[state]);

/**
 * Settings → AI chat (#559): the provider, the key with its test, the models, and removing the key. All of it stays on this device (ADR 0087).
 * @returns The page
 */
const AiSettings = (): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors);
    const { provider, access, keyTest, keyDetail, models, modelsProblem, isShown, show, chooseProvider, change, test, loadModels } = useAiSettings();
    // What is typed as the new key; null while the stored one is shown with its end only.
    const [typedKey, setTypedKey] = useState<string | null>(null);
    const [choosing, setChoosing] = useState<AiModelUse | null>(null);

    const newKey = typedKey?.trim() ?? '';
    const hasKey = access.key !== '';
    const problem = problemText(keyTest);
    const modelsProblemText = problemText(modelsProblem);

    const handleTest = (): void => {
        setTypedKey(null);
        void test(newKey ? { key: newKey } : {});
    };

    const handleRemove = (): void => {
        confirmAlert(t('remove'), t('removeMessage', { provider: provider === 'near' ? t('near') : access.address }), () => {
            setTypedKey(null);
            change({ key: '', chatModel: null, imageModel: null });
        }, t('removeConfirm'), { icon: 'trash' });
    };

    const openModels = (use: AiModelUse): void => {
        setChoosing(use);
        void loadModels();
    };

    const modelName = (id: string | null, fallback: string): string => (id === null ? fallback : models?.find(model => model.id === id)?.name ?? id);

    const renderModelRow = (use: AiModelUse, value: string, divided: boolean): ReactElement => (
        <TouchableOpacity
            style={[shared.cardRow, shared.cardRowInline, divided ? shared.cardRowDivider : null]}
            onPress={() => openModels(use)}
            accessibilityRole="button"
            accessibilityLabel={`${t(use)}: ${value}`}
            testID={`ai-choose-${use}`}
        >
            <View style={styles.rowText}>
                <Text style={shared.cardRowTitle}>{t(use)}</Text>
                <SettingHint style={shared.cardRowHint}>{t(`${use}Hint`)}</SettingHint>
            </View>
            <Text style={styles.value} numberOfLines={2}>{value}</Text>
            <ChevronRightIcon color={colors.textSecondary} size={20} />
        </TouchableOpacity>
    );

    return (
        <View>
            <Card style={[settingsPageStyles.rowsCard, styles.about]}>
                <SettingToggleRow label={t('show')} description={t('about')} value={isShown} onValueChange={show} testID="ai-show" />
            </Card>
            <View style={settingsPageStyles.section}>
                <SectionHeader title={t('provider')} />
                <SegmentedControl
                    options={AI_PROVIDERS.map(value => ({ value, label: t(value), testID: `ai-provider-${value}` }))}
                    selected={provider}
                    onSelect={next => { setTypedKey(null); chooseProvider(next); }}
                    stretch
                />
                {provider === 'other' ? (
                    <Card style={styles.addressCard}>
                        <InputField
                            label={t('address')}
                            value={access.address}
                            onChangeText={address => change({ address })}
                            placeholder={t('addressExample')}
                            keyboardType="url"
                            style={styles.field}
                            onCard
                            testID="ai-address"
                        />
                        <SettingHint style={styles.note}>{t('addressHint')}</SettingHint>
                    </Card>
                ) : null}
            </View>
            <View style={settingsPageStyles.section}>
                <SectionHeader title={t('key')} />
                <Card style={styles.card}>
                    {hasKey && typedKey === null ? (
                        <TouchableOpacity
                            style={[styles.maskedKey, problem && keyTest === 'key' ? styles.wrongKey : null]}
                            onPress={() => setTypedKey('')}
                            accessibilityRole="button"
                            accessibilityLabel={t('keyChange', { end: access.key.slice(-SHOWN_KEY_END) })}
                            testID="ai-key-stored"
                        >
                            <Text style={styles.maskedText}>{KEY_DOTS} {access.key.length > 2 * SHOWN_KEY_END ? access.key.slice(-SHOWN_KEY_END) : ''}</Text>
                        </TouchableOpacity>
                    ) : (
                        <InputField
                            value={typedKey ?? ''}
                            onChangeText={setTypedKey}
                            placeholder={t('keyExample')}
                            accessibilityLabel={t('key')}
                            secureTextEntry
                            autoFocus={typedKey !== null}
                            onSubmit={handleTest}
                            style={styles.field}
                            onCard
                            testID="ai-key"
                        />
                    )}
                    <Button
                        title={t('test')}
                        variant={newKey ? 'primary' : 'secondary'}
                        onPress={handleTest}
                        loading={keyTest === 'running'}
                        disabled={!newKey && !hasKey}
                        testID="ai-test"
                    />
                    {keyTest === 'works' || problem ? (
                        <View style={styles.result} accessibilityLiveRegion="polite" testID="ai-test-result">
                            {problem ? <WarningIcon color={colors.errorText} size={19} /> : <CheckIcon color={colors.primaryText} size={19} />}
                            <Text style={[styles.resultText, problem ? styles.problem : null]}>{problem ? t(problem) : t('works')}{problem === 'problemRefused' && keyDetail ? ` (${keyDetail})` : ''}</Text>
                        </View>
                    ) : null}
                    <View style={styles.line} />
                    <Text style={styles.note}>{t('staysHere')}</Text>
                    <SettingHint style={styles.note}>{t('testHint')}</SettingHint>
                </Card>
            </View>
            {hasKey ? (
                <>
                    <View style={settingsPageStyles.section}>
                        <SectionHeader title={t('models')} />
                        <Card style={settingsPageStyles.rowsCard}>
                            {renderModelRow('chat', modelName(access.chatModel, t('choose')), false)}
                            {renderModelRow('images', modelName(access.imageModel, t('likeChat')), true)}
                        </Card>
                        <Text style={[styles.note, styles.costs]}>{t('costs')}</Text>
                    </View>
                    <DishPictureRun access={access} />
                    <AiSpending isUnpriced={models?.find(({ id }) => id === access.chatModel)?.price === null} />
                    <Card style={settingsPageStyles.rowsCard}>
                        <SettingsRow icon={<TrashIcon color={colors.errorText} size={22} />} title={t('remove')} onPress={handleRemove} danger testID="ai-remove" />
                    </Card>
                </>
            ) : null}
            <AiModelSheet
                visible={choosing !== null}
                use={choosing ?? 'chat'}
                models={models}
                problem={modelsProblemText ? t(modelsProblemText) : null}
                selected={choosing === 'images' ? access.imageModel : access.chatModel}
                onSelect={id => change(choosing === 'images' ? { imageModel: id } : { chatModel: id })}
                onClose={() => setChoosing(null)}
            />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    about: {
        marginBottom: 18,
    },
    card: {
        gap: 14,
    },
    addressCard: {
        marginTop: 12,
        gap: 10,
    },
    field: {
        marginBottom: 0,
    },
    maskedKey: {
        ...smallSurface(colors),
        borderRadius: FIELD_RADIUS,
        height: FIELD_HEIGHT,
        paddingHorizontal: 16,
        justifyContent: 'center',
    },
    wrongKey: {
        borderColor: colors.errorText,
    },
    maskedText: {
        ...TEXT.listItem,
        color: colors.text,
    },
    result: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
    },
    resultText: {
        ...TEXT.label,
        flex: 1,
        color: colors.primaryText,
    },
    problem: {
        color: colors.errorText,
    },
    line: {
        borderTopWidth: 1.5,
        borderTopColor: colors.line,
    },
    note: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    costs: {
        marginTop: 12,
        marginHorizontal: 6,
    },
    rowText: {
        flex: 1,
    },
    value: {
        ...TEXT.secondary,
        color: colors.textSecondary,
        maxWidth: '50%',
        textAlign: 'right',
    },
});

export default AiSettings;
