/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { FIELD_RADIUS, SMALL_EDGE_WIDTH, smallSurface } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { createImportKey, SHORTCUT_HEART_PATH, SHORTCUT_SLEEP_PATH, SHORTCUT_STEPS_PATH, SHORTCUT_WEIGHT_PATH } from '@core/healthImport';
import { copyText } from '@core/share';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import Button from '@shared/Button';
import IconButton from '@shared/IconButton';
import { CheckIcon, CopyIcon } from '@shared/icons';
import { settingsPageStyles } from '@features/settings/settingsStyles';
import strings from './HealthImportSection.i18n';
import SettingHint from '@shared/SettingHint';

/** Props of {@link HealthImportSection}. */
export interface HealthImportSectionProps {
    /** The web app's address, e.g. `https://fit-fuel-mobile.pages.dev`. */
    origin: string;
}

type Field = 'address' | 'steps-address' | 'sleep-address' | 'heart-address' | 'key';

const STEPS_SETUP = ['stepsSetup1', 'stepsSetup2', 'stepsSetup3', 'stepsSetup4'] as const;
const SLEEP_SETUP = ['sleepSetup1', 'sleepSetup2', 'sleepSetup3', 'sleepSetup4'] as const;

const HEART_SETUP = ['heartSetup1', 'heartSetup2', 'heartSetup3', 'heartSetup4', 'heartSetup5'] as const;

const COPY_ICON_SIZE = 20;

/**
 * Settings → Cloud & Apple Health → Apple Health, in the web app: creates the key the iOS Shortcuts
 * send the weight, the steps, the sleep and the pulse with, and shows it once together with the addresses to send to, each ready to copy;
 * below, how to set up the Shortcuts for the steps (#546), the sleep (#530) and the heart (#556).
 * @param props - Component props, see {@link HealthImportSectionProps}
 * @returns The section
 */
const HealthImportSection = ({ origin }: HealthImportSectionProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [key, setKey] = useState<string | null>(null);
    const [problem, setProblem] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [copiedField, setCopiedField] = useState<Field | null>(null);

    const handleCreate = async (): Promise<void> => {
        setBusy(true);
        setProblem(null);
        const result = await createImportKey();
        setBusy(false);
        if ('key' in result) {
            setKey(result.key);
            setCopiedField(null);
        } else {
            setProblem(result.error === 'not-configured' ? t('notConfigured') : t('failed'));
        }
    };

    const handleCopy = async (field: Field, text: string): Promise<void> => {
        if (await copyText(text)) setCopiedField(field);
    };

    // A labelled, read-only field with a small copy button inside; the new key is outlined in the accent.
    const renderValue = (field: Field, label: string, value: string): ReactElement => (
        <View style={styles.fieldGroup}>
            <Text style={styles.label}>{label}</Text>
            <View style={[styles.field, field === 'key' ? styles.keyField : null]}>
                <Text selectable style={styles.value} numberOfLines={2} testID={`health-import-${field}`}>{value}</Text>
                <IconButton
                    onPress={() => { void handleCopy(field, value); }}
                    accessibilityLabel={copiedField === field ? t('copied') : t('copy')}
                    testID={`health-import-copy-${field}`}
                >
                    {copiedField === field
                        ? <CheckIcon color={colors.primaryText} size={COPY_ICON_SIZE} />
                        : <CopyIcon color={colors.textSecondary} size={COPY_ICON_SIZE} />}
                </IconButton>
            </View>
        </View>
    );

    return (
        <View style={settingsPageStyles.section}>
            <SectionHeader title={t('title')} />
            <Card style={styles.card}>
                <SettingHint style={styles.description}>{t('description')}</SettingHint>
                {renderValue('address', t('address'), origin + SHORTCUT_WEIGHT_PATH)}
                {renderValue('steps-address', t('stepsAddress'), origin + SHORTCUT_STEPS_PATH)}
                {renderValue('sleep-address', t('sleepAddress'), origin + SHORTCUT_SLEEP_PATH)}
                {renderValue('heart-address', t('heartAddress'), origin + SHORTCUT_HEART_PATH)}
                {key ? renderValue('key', t('key'), key) : null}

                {key ? (
                    <Button
                        title={copiedField === 'key' ? t('copied') : t('copyKey')}
                        onPress={() => { void handleCopy('key', key); }}
                        icon={<CopyIcon color={colors.onPrimary} size={COPY_ICON_SIZE} />}
                        testID="health-import-copy-key-button"
                    />
                ) : null}
                <Button
                    title={key ? t('newKey') : t('createKey')}
                    variant={key ? 'secondary' : 'primary'}
                    onPress={() => { void handleCreate(); }}
                    loading={busy}
                    disabled={busy}
                    testID="health-import-create-key"
                />
                <Text style={[styles.note, problem ? styles.problem : null]}>{problem ?? t('replaceKey')}</Text>
                <View style={styles.setup} testID="health-import-steps-setup">
                    <Text style={styles.label}>{t('stepsSetup')}</Text>
                    {STEPS_SETUP.map((step, index) => (
                        <Text key={step} style={styles.description}>{`${index + 1}. ${t(step)}`}</Text>
                    ))}
                </View>
                <View style={styles.setup} testID="health-import-sleep-setup">
                    <Text style={styles.label}>{t('sleepSetup')}</Text>
                    {SLEEP_SETUP.map((step, index) => (
                        <Text key={step} style={styles.description}>{`${index + 1}. ${t(step)}`}</Text>
                    ))}
                </View>
                <View style={styles.setup} testID="health-import-heart-setup">
                    <Text style={styles.label}>{t('heartSetup')}</Text>
                    {HEART_SETUP.map((step, index) => (
                        <Text key={step} style={styles.description}>{`${index + 1}. ${t(step)}`}</Text>
                    ))}
                </View>
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        gap: 14,
    },
    description: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    fieldGroup: {
        gap: 8,
    },
    setup: {
        gap: 6,
    },
    label: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    field: {
        ...smallSurface(colors),
        borderRadius: FIELD_RADIUS,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 16,
        paddingRight: 6,
        paddingVertical: 6,
        gap: 8,
    },
    keyField: {
        borderColor: colors.primary,
        borderWidth: SMALL_EDGE_WIDTH,
    },
    value: {
        ...TEXT.listItem,
        color: colors.text,
        flex: 1,
        // Lets a long address break on the web instead of pushing the copy button out of the card.
        minWidth: 0,
    },
    note: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    problem: {
        color: colors.warningText,
    },
});

export default HealthImportSection;
