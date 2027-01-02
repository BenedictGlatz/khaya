/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import common from '@i18n/common.i18n';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING } from '@theme/surfaces';
import IconButton from '@shared/IconButton';
import { CloseIcon } from '@shared/icons';

/** Props of {@link SheetHeader}. */
export interface SheetHeaderProps {
    /** What the sheet is for, already translated: Add ingredient. */
    title: string;
    /** A line under the title: where and when, for example. */
    subtitle?: string;
    onClose: () => void;
    /** Something beside the close button, such as a link that acts on the whole sheet. */
    children?: ReactNode;
    /** Handle of the close button. */
    closeTestID?: string;
}

/**
 * The top of a sheet or dialog (#243): its title, and a round close button on
 * the right, like the buttons of a page header.
 * @param props - Component props, see {@link SheetHeaderProps}
 * @returns The header
 */
const SheetHeader = ({ title, subtitle, onClose, children, closeTestID }: SheetHeaderProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(common);
    const styles = createStyles(colors);
    return (
        <View style={styles.header}>
            <View style={styles.titles}>
                <Text style={styles.title} numberOfLines={2} accessibilityRole="header">{title}</Text>
                {subtitle ? <Text style={styles.subtitle} numberOfLines={2}>{subtitle}</Text> : null}
            </View>
            {children ? <View style={styles.extra}>{children}</View> : null}
            <IconButton onPress={onClose} accessibilityLabel={t('common:close')} testID={closeTestID}>
                <CloseIcon color={colors.text} size={20} />
            </IconButton>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 16,
        paddingBottom: 12,
    },
    // Pushed to the close button.
    extra: {
        marginLeft: 'auto',
    },
    titles: {
        flexShrink: 1,
        gap: 2,
    },
    title: {
        ...TEXT.cardTitle,
        color: colors.text,
    },
    subtitle: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
});

export default SheetHeader;
