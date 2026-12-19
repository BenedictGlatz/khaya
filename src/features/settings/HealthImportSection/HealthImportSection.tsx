/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { listItemSurface, smallSurface } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { createImportKey, SHORTCUT_WEIGHT_PATH } from '@core/healthImport';
import { copyText } from '@core/share';
import { createSettingsStyles } from '@features/settings/settingsStyles';
import strings from './HealthImportSection.i18n';

/** Props of {@link HealthImportSection}. */
export interface HealthImportSectionProps {
    /** The web app's address, e.g. `https://fit-fuel-mobile.pages.dev`. */
    origin: string;
}

type Field = 'address' | 'key';

/**
 * Settings → Cloud & Apple Health → Apple Health, in the web app: creates the key the iOS Shortcut
 * sends the weight with, and shows it once together with the address to send to.
 * @param props - Component props, see {@link HealthImportSectionProps}
 * @returns The section
 */
const HealthImportSection = ({ origin }: HealthImportSectionProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors, isDarkMode);
    const [key, setKey] = useState<string | null>(null);
    const [problem, setProblem] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [copiedField, setCopiedField] = useState<Field | null>(null);
    const address = origin + SHORTCUT_WEIGHT_PATH;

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

    const renderValue = (field: Field, label: string, value: string): ReactElement => (
        <View style={styles.valueCard}>
            <View style={styles.valueText}>
                <Text style={shared.settingDescription}>{label}</Text>
                <Text selectable style={styles.value} testID={`health-import-${field}`}>{value}</Text>
            </View>
            <TouchableOpacity
                style={styles.copyButton}
                onPress={() => { void handleCopy(field, value); }}
                accessibilityRole="button"
            >
                <Text style={styles.copyText}>{copiedField === field ? t('copied') : t('copy')}</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={shared.section}>
            <Text style={shared.sectionTitle}>{t('title')}</Text>
            <Text style={[shared.settingDescription, styles.paragraph]}>{t('description')}</Text>

            {renderValue('address', t('address'), address)}
            {key ? renderValue('key', t('key'), key) : null}

            <TouchableOpacity
                testID="health-import-create-key"
                style={shared.settingButton}
                onPress={() => { void handleCreate(); }}
                disabled={busy}
            >
                <Text style={shared.settingButtonText}>{t('createKey')}</Text>
            </TouchableOpacity>
            <Text style={[shared.settingDescription, styles.paragraph, styles.note]}>
                {problem ?? t('replaceKey')}
            </Text>
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    paragraph: {
        paddingHorizontal: 16,
        marginBottom: 12,
        lineHeight: 18,
    },
    note: {
        marginTop: 8,
    },
    valueCard: {
        flexDirection: 'row',
        alignItems: 'center',
        ...listItemSurface(colors, isDarkMode),
        padding: 16,
        marginBottom: 10,
        gap: 12,
    },
    valueText: {
        flex: 1,
    },
    value: {
        ...TEXT.secondary,
        color: colors.text,
        marginTop: 4,
    },
    copyButton: {
        ...smallSurface(colors),
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 16,
    },
    copyText: {
        ...TEXT.label,
        color: colors.primaryText,
    },
});

export default HealthImportSection;
