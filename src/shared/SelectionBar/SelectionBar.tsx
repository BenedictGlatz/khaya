import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { CloseIcon, TrashIcon } from '@shared/icons';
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
 * The bar at the bottom of a list while several items are chosen, in place of
 * the add button: how many are chosen, a cross that ends the selection, "All",
 * and Delete.
 * @param props - Component props, see {@link SelectionBarProps}
 * @returns The bar
 */
const SelectionBar = ({ count, onCancel, onSelectAll, onDelete, testIDPrefix }: SelectionBarProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);

    return (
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
            <Text style={[styles.count, { color: colors.text }]}>{t('selected', { count })}</Text>
            <TouchableOpacity testID={`${testIDPrefix}-all`} onPress={onSelectAll} hitSlop={BUTTON_HIT_SLOP}>
                <Text style={[styles.allText, { color: colors.primary }]}>{t('selectAll')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
                testID={`${testIDPrefix}-delete`}
                style={[styles.deleteButton, { backgroundColor: colors.error }]}
                onPress={onDelete}
                activeOpacity={0.8}
            >
                <TrashIcon color={colors.onPrimary} size={18} />
                <Text style={[styles.deleteText, { color: colors.onPrimary }]}>{t('common:delete')}</Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    bar: {
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 16,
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
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 12,
    },
    deleteText: {
        fontSize: 15,
        fontWeight: '700',
    },
});

export default SelectionBar;
