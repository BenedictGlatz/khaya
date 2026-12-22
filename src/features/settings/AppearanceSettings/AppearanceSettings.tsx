/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeMode } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { LIST_ITEM_RADIUS, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import AccentPicker from '@features/settings/AccentPicker';
import LanguagePicker from '@features/settings/LanguagePicker';
import { MonitorIcon, MoonIcon, SunIcon } from '@features/settings/SettingsIcons';
import type { SettingsIconProps } from '@features/settings/SettingsIcons';
import { settingsPageStyles } from '@features/settings/settingsStyles';
import strings from './AppearanceSettings.i18n';
import SettingHint from '@shared/SettingHint';

// The modes in the order the tiles show them, each with its icon.
const MODES: ReadonlyArray<[ThemeMode, (props: SettingsIconProps) => ReactElement]> = [
    ['dark', MoonIcon],
    ['light', SunIcon],
    ['system', MonitorIcon],
];
const MODE_ICON_SIZE = 22;

/**
 * Settings → Appearance (#256): the language, dark, light or as the device, and the accent colour
 * picked on a band of every hue. The mode and the language stay on this device; the accent is synced
 * with the settings.
 * @returns The page
 */
const AppearanceSettings = (): ReactElement => {
    const { colors, themeMode, setThemeMode, accentHue, setAccentHue } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    return (
        <View>
            <View style={settingsPageStyles.section}>
                <SectionHeader title={t('language')} />
                <Card style={settingsPageStyles.rowsCard}>
                    <LanguagePicker />
                </Card>
            </View>

            <View style={settingsPageStyles.section}>
                <SectionHeader title={t('mode')} />
                <Card style={styles.modes}>
                    {MODES.map(([mode, Icon]) => {
                        const selected = mode === themeMode;
                        return (
                            <Pressable
                                key={mode}
                                style={[styles.mode, selected ? styles.modeSelected : null]}
                                onPress={() => setThemeMode(mode)}
                                accessibilityRole="radio"
                                accessibilityState={{ selected }}
                                accessibilityLabel={t(mode)}
                                testID={`appearance-mode-${mode}`}
                            >
                                <Icon color={selected ? colors.text : colors.textSecondary} size={MODE_ICON_SIZE} />
                                <Text style={[styles.modeLabel, selected ? styles.modeLabelSelected : null]}>{t(mode)}</Text>
                            </Pressable>
                        );
                    })}
                </Card>
            </View>

            <View style={settingsPageStyles.section}>
                <SectionHeader
                    title={t('accent')}
                    actionLabel={accentHue === null ? undefined : t('reset')}
                    onAction={accentHue === null ? undefined : () => setAccentHue(null)}
                    actionTestID="appearance-accent-reset"
                />
                <Card style={styles.accentCard}>
                    <AccentPicker
                        hue={accentHue}
                        onPick={setAccentHue}
                        accessibilityLabel={t('accent')}
                        colorName={(name) => t(name)}
                        testID="appearance-accent"
                    />
                    <SettingHint style={styles.hint}>{t('accentHint')}</SettingHint>
                </Card>
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    modes: {
        flexDirection: 'row',
        gap: 10,
    },
    mode: {
        flex: 1,
        alignItems: 'center',
        gap: 6,
        paddingVertical: 14,
        borderRadius: LIST_ITEM_RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceLight,
    },
    modeSelected: {
        borderColor: colors.primary,
        backgroundColor: colors.primarySoft,
    },
    modeLabel: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    modeLabelSelected: {
        color: colors.text,
    },
    accentCard: {
        gap: 12,
    },
    hint: {
        ...TEXT.label,
        color: colors.textMuted,
    },
});

export default AppearanceSettings;
