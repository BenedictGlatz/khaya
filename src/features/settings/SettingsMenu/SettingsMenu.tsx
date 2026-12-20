/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import type { SyncAttention } from '@core/sync';
import { ChatIcon, ChevronIcon, DatabaseIcon, GearIcon, ResetIcon } from '@features/settings/SettingsIcons';
import { CloudIcon } from '@shared/icons';
import type { SettingsIconProps } from '@features/settings/SettingsIcons';
import type { SettingsPage } from '@features/settings/settingsPages';
import strings from './SettingsMenu.i18n';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { CARD_PADDING, cardSurface } from '@theme/surfaces';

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

// The menu's cards: the everyday settings, the account and data, and resetting
// apart from the rest. Profile and goals open from the profile card above.
const MENU_CARDS: SettingsPage[][] = [['general'], ['cloud', 'claude', 'data']];
const WEB_PAGES: ReadonlySet<SettingsPage> = new Set(['cloud', 'claude']);
// The round wash behind each row's icon.
const ICON_CIRCLE = 44;
const STATUS_DOT = 8;

/** The icon of each page the menu lists. */
const PAGE_ICONS: Partial<Record<SettingsPage, (props: SettingsIconProps) => ReactElement>> = {
    general: GearIcon,
    cloud: CloudIcon,
    claude: ChatIcon,
    data: DatabaseIcon,
    reset: ResetIcon,
};

/**
 * The menu of Settings (#243): the pages in cards, each row with its icon on a
 * soft circle, what it holds and an arrow; the cloud row says how the sync
 * stands instead. Resetting comes last in red, then the app version.
 * @param props - Component props, see {@link SettingsMenuProps}
 * @returns The rendered menu
 */
const SettingsMenu = ({ onOpen, showWebPages, cloudAttention, version }: SettingsMenuProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors, isDarkMode);

    // How the sync stands, in the colour of the cloud row's dot.
    const syncState = {
        none: { color: colors.primaryText, label: t('syncDone') },
        waiting: { color: colors.warning, label: t('syncWaitingShort') },
        action: { color: colors.error, label: t('syncActionShort') },
    }[cloudAttention];

    // One row: the page's icon, title, what it holds, and an arrow (the cloud
    // row: the sync's state). Rows after the first in a card get a line above them.
    const renderRow = (page: SettingsPage, index: number, danger = false): ReactElement => {
        const Icon = PAGE_ICONS[page] ?? GearIcon;
        const isCloud = page === 'cloud';
        return (
            <TouchableOpacity
                key={page}
                testID={`settings-open-${page}`}
                style={[styles.row, index > 0 && styles.rowDivider]}
                onPress={() => onOpen(page)}
                accessibilityRole="button"
                accessibilityLabel={t(page)}
                accessibilityHint={isCloud && cloudAttention !== 'none' ? t(cloudAttention === 'action' ? 'syncAction' : 'syncWaiting') : t(`${page}Hint`)}
            >
                <View style={[styles.icon, danger && styles.dangerIcon]}>
                    <Icon color={danger ? colors.error : colors.primaryText} size={22} />
                </View>
                <View style={styles.rowText}>
                    <Text style={[styles.rowTitle, danger && styles.dangerTitle]}>{t(page)}</Text>
                    {danger ? null : <Text style={styles.rowHint}>{t(`${page}Hint`)}</Text>}
                </View>
                {isCloud ? (
                    <View style={styles.status} testID={cloudAttention === 'none' ? undefined : `settings-sync-dot-${cloudAttention}`}>
                        <View style={[styles.dot, { backgroundColor: syncState.color }]} />
                        <Text style={[styles.statusText, { color: syncState.color }]}>{syncState.label}</Text>
                    </View>
                ) : null}
                {isCloud || danger ? null : <ChevronIcon color={colors.textSecondary} />}
            </TouchableOpacity>
        );
    };

    return (
        <View>
            {MENU_CARDS.map(pages => {
                const shown = pages.filter(page => showWebPages || !WEB_PAGES.has(page));
                return <View key={pages.join('-')} style={styles.card}>{shown.map((page, index) => renderRow(page, index))}</View>;
            })}
            <View style={styles.card}>{renderRow('reset', 0, true)}</View>
            <Text style={styles.version}>{t('app')} · {t('version')} {version}</Text>
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    card: {
        ...cardSurface(colors, isDarkMode),
        paddingHorizontal: CARD_PADDING,
        marginBottom: 20,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: 14,
        minHeight: 72,
    },
    rowDivider: {
        borderTopWidth: 1.5,
        borderTopColor: colors.line,
    },
    icon: {
        width: ICON_CIRCLE,
        height: ICON_CIRCLE,
        borderRadius: ICON_CIRCLE / 2,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dangerIcon: {
        backgroundColor: colors.errorSoft,
    },
    rowText: {
        flex: 1,
    },
    rowTitle: {
        ...TEXT.cardTitle,
        fontSize: 19,
        lineHeight: 24,
        color: colors.text,
    },
    dangerTitle: {
        color: colors.error,
    },
    rowHint: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 14,
        color: colors.textSecondary,
    },
    status: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    dot: {
        width: STATUS_DOT,
        height: STATUS_DOT,
        borderRadius: STATUS_DOT / 2,
    },
    statusText: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 14,
    },
    version: {
        ...TEXT.label,
        textAlign: 'center',
        color: colors.textSecondary,
    },
});

export default SettingsMenu;
