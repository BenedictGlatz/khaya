/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { refeedBalance } from '@core/calculations';
import { useTranslations } from '@i18n/useTranslations';
import { ChevronRightIcon } from '@shared/icons';
import type { RefeedState } from '@shared/useGoalProfile';
import RefeedSheet from './RefeedSheet';
import strings from './RefeedRow.i18n';

/** Props of {@link RefeedRow}. */
export interface RefeedRowProps {
    refeed: RefeedState;
}

/**
 * The saved refeed days at the foot of the phase card (#446); a tap opens the sheet to spend them.
 * @param props - Component props, see {@link RefeedRowProps}
 * @returns The row and its sheet
 */
const RefeedRow = ({ refeed }: RefeedRowProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [isOpen, setIsOpen] = useState(false);
    const { saved, isRefeedToday } = refeedBalance(refeed.plan);

    return (
        <>
            <TouchableOpacity style={styles.row} onPress={() => setIsOpen(true)} accessibilityRole="button" testID="refeed-row">
                <Text style={styles.title}>{t('title')}</Text>
                {isRefeedToday ? <Text style={styles.today} testID="refeed-today">{t('today')}</Text> : null}
                <Text style={styles.saved} testID="refeed-saved">{t('saved', { saved })}</Text>
                <ChevronRightIcon color={colors.textSecondary} size={18} />
            </TouchableOpacity>
            <RefeedSheet visible={isOpen} refeed={refeed} onClose={() => setIsOpen(false)} />
        </>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        minHeight: MIN_TOUCH_TARGET,
        marginTop: 10,
        marginBottom: -8,
        borderTopWidth: 1,
        borderTopColor: colors.line,
    },
    title: {
        ...TEXT.link,
        flex: 1,
        color: colors.text,
    },
    today: {
        ...TEXT.link,
        color: colors.primaryText,
    },
    saved: {
        ...TEXT.link,
        color: colors.textSecondary,
    },
});

export default RefeedRow;
