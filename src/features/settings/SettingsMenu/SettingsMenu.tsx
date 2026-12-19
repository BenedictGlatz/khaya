/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import type { SyncAttention } from '@core/sync';
import { ChevronIcon } from '@features/settings/SettingsIcons';
import type { SettingsPage } from '@features/settings/settingsPages';
import strings from './SettingsMenu.i18n';
import { TEXT } from '@theme/typography';
import { cardSurface } from '@theme/surfaces';

/** Props of {@link SettingsMenu}. */
export interface SettingsMenuProps {
    /** Opens one page of the settings. */
    onOpen: (page: SettingsPage) => void;
    /** Whether to list the cloud and Claude pages, which only the web app has. */
    showWebPages: boolean;
    /** Whether the cloud sync needs attention, shown as a dot on its row. */
    cloudAttention: SyncAttention;
    /** The app version to show below the list. */
    version: string;
}

// The pages in the order the menu lists them. Resetting comes last, apart from the rest.
const EVERYDAY_PAGES: SettingsPage[] = ['general', 'goals', 'cloud', 'claude', 'data'];
const WEB_PAGES: ReadonlySet<SettingsPage> = new Set(['cloud', 'claude']);

/**
 * The first view of Settings: one row per page, each with what it holds and
 * an arrow, and the app version at the bottom.
 * @param props - Component props, see {@link SettingsMenuProps}
 * @returns The rendered menu
 */
const SettingsMenu = ({ onOpen, showWebPages, cloudAttention, version }: SettingsMenuProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors, isDarkMode);

    const pages = EVERYDAY_PAGES.filter(page => showWebPages || !WEB_PAGES.has(page));

    // One row: the page's title, what it holds, and an arrow. Rows after the
    // first in a card get a line above them.
    const renderRow = (page: SettingsPage, index: number, danger = false): ReactElement => {
        const dotColor = { none: null, waiting: colors.warning, action: colors.error }[page === 'cloud' ? cloudAttention : 'none'];
        return (
            <TouchableOpacity
                key={page}
                testID={`settings-open-${page}`}
                style={[styles.row, index > 0 && styles.rowDivider]}
                onPress={() => onOpen(page)}
                accessibilityRole="button"
                accessibilityLabel={t(page)}
                accessibilityHint={dotColor ? t(cloudAttention === 'action' ? 'syncAction' : 'syncWaiting') : t(`${page}Hint`)}
            >
                <View style={styles.rowText}>
                    <Text style={[styles.rowTitle, danger && styles.dangerTitle]}>{t(page)}</Text>
                    <Text style={styles.rowHint}>{t(`${page}Hint`)}</Text>
                </View>
                {dotColor ? <View testID={`settings-sync-dot-${cloudAttention}`} style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
                <ChevronIcon color={colors.textSecondary} />
            </TouchableOpacity>
        );
    };

    return (
        <View>
            <View style={styles.card}>{pages.map((page, index) => renderRow(page, index))}</View>
            <View style={styles.card}>{renderRow('reset', 0, true)}</View>
            <Text style={styles.version}>{t('version')} {version}</Text>
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    card: {
        ...cardSurface(colors, isDarkMode),
        marginBottom: 22,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 18,
        minHeight: 68,
    },
    rowDivider: {
        borderTopWidth: 1,
        borderTopColor: colors.line,
    },
    rowText: {
        flex: 1,
        marginRight: 12,
    },
    rowTitle: {
        ...TEXT.listItem,
        color: colors.text,
        marginBottom: 2,
    },
    dangerTitle: {
        color: colors.error,
    },
    rowHint: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    dot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginRight: 8,
    },
    version: {
        ...TEXT.label,
        textAlign: 'center',
        color: colors.textSecondary,
    },
});

export default SettingsMenu;
