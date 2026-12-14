import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { CloseIcon, TrashIcon } from '@shared/icons';
import { FLOATING_BUTTON_BOTTOM } from '@core/constants';
import strings from './SelectionBar.i18n';

/** Props of {@link SelectionBar}. */
export interface SelectionBarProps {
    /** How many items are chosen. */
    count: number;
    /** Ends the selection without changing anything. */
    onCancel: () => void;
    /** Chooses every item the list shows. */
    onSelectAll: () => void;
    /** Removes the chosen items; the screen asks first. */
    onDelete: () => void;
    /** Prefix of the bar's test handles: `<prefix>-delete`, `<prefix>-cancel`, `<prefix>-all`. */
    testIDPrefix: string;
}

const BUTTON_HIT_SLOP = { top: 10, bottom: 10, left: 10, right: 10 };

/**
 * What a list shows at its bottom while several items are chosen: a bar with
 * a cross that ends the selection, how many are chosen and "All", and in the
 * place of the round + button a round red Delete button with a bin.
 * @param props - Component props, see {@link SelectionBarProps}
 * @returns The bar
 */
const SelectionBar = ({ count, onCancel, onSelectAll, onDelete, testIDPrefix }: SelectionBarProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);

    return (
        <>
            <View style={[styles.bar, { backgroundColor: colors.surface, borderColor: colors.surfaceLight }]}>
                <TouchableOpacity
                    testID={`${testIDPrefix}-cancel`}
                    onPress={onCancel}
                    hitSlop={BUTTON_HIT_SLOP}
                    accessibilityRole="button"
                    accessibilityLabel={t('endSelection')}
                >
                    <CloseIcon color={colors.text} size={22} />
                </TouchableOpacity>
                <Text style={[styles.count, { color: colors.text }]} numberOfLines={1}>{t('selected', { count })}</Text>
                <TouchableOpacity testID={`${testIDPrefix}-all`} onPress={onSelectAll} hitSlop={BUTTON_HIT_SLOP}>
                    <Text style={[styles.allText, { color: colors.primary }]}>{t('selectAll')}</Text>
                </TouchableOpacity>
            </View>
            {/* Round and in the place of the + button, red with a bin. */}
            <TouchableOpacity
                testID={`${testIDPrefix}-delete`}
                style={[styles.deleteButton, { backgroundColor: colors.error }]}
                onPress={onDelete}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={t('common:delete')}
            >
                <TrashIcon color={colors.onPrimary} size={26} strokeWidth={2.2} />
            </TouchableOpacity>
        </>
    );
};

// The round button matches the + button it replaces.
const ROUND_BUTTON_SIZE = 56;
const SIDE_MARGIN = 20;
const GAP_TO_BUTTON = 12;

const styles = StyleSheet.create({
    bar: {
        position: 'absolute',
        left: SIDE_MARGIN,
        right: SIDE_MARGIN + ROUND_BUTTON_SIZE + GAP_TO_BUTTON,
        bottom: FLOATING_BUTTON_BOTTOM,
        height: ROUND_BUTTON_SIZE,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingHorizontal: 16,
        borderRadius: ROUND_BUTTON_SIZE / 2,
        borderWidth: 1,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    count: {
        flex: 1,
        fontSize: 16,
        fontWeight: '600',
    },
    allText: {
        fontSize: 15,
        fontWeight: '600',
    },
    deleteButton: {
        position: 'absolute',
        right: SIDE_MARGIN,
        bottom: FLOATING_BUTTON_BOTTOM,
        width: ROUND_BUTTON_SIZE,
        height: ROUND_BUTTON_SIZE,
        borderRadius: ROUND_BUTTON_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
});

export default SelectionBar;
