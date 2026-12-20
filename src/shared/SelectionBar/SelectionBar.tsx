/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import { CloseIcon, TrashIcon } from '@shared/icons';
import HapticPressOverlay, { pressBelowOverlay } from '@shared/HapticPressOverlay';
import type { SelectionState } from '@shared/useSelection';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import strings from './SelectionBar.i18n';

/** Props of {@link SelectionBar}. */
export interface SelectionBarProps {
    /** How many items are chosen. */
    count: number;
    /** Ends the selection without changing anything. */
    onCancel: () => void;
    /** How many of the items the list shows are chosen; drawn on the "All" chip. */
    allState: SelectionState;
    /** Chooses every item the list shows, or lets them all go when all are chosen. */
    onToggleAll: () => void;
    /** Removes the chosen items; the screen asks first. Disabled while none is chosen. */
    onDelete: () => void;
    /** Prefix of the bar's test handles: `<prefix>-delete`, `<prefix>-cancel`, `<prefix>-all`. */
    testIDPrefix: string;
}

const BUTTON_HIT_SLOP = { top: 10, bottom: 10, left: 10, right: 10 };
// The bar's height, and the round red button at its end.
const BAR_HEIGHT = 64;
const DELETE_SIZE = 46;
const ALL_HEIGHT = 40;

/**
 * What a list shows under its title while several items are chosen (#243): a
 * round bar with a cross that ends the selection, how many are chosen, an
 * "All" chip and a round red button with a bin that deletes them.
 *
 * "All" chooses every shown item unless all are chosen, then lets them all
 * go; it is filled with the accent's wash while all are chosen.
 * @param props - Component props, see {@link SelectionBarProps}
 * @returns The bar
 */
const SelectionBar = ({ count, allState, onCancel, onToggleAll, onDelete, testIDPrefix }: SelectionBarProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const allChosen = allState === 'all';
    const nothingChosen = count === 0;

    return (
        <View style={styles.bar} testID={`${testIDPrefix}-bar`}>
            <TouchableOpacity
                testID={`${testIDPrefix}-cancel`}
                style={styles.cancel}
                onPress={onCancel}
                hitSlop={BUTTON_HIT_SLOP}
                accessibilityRole="button"
                accessibilityLabel={t('endSelection')}
            >
                <CloseIcon color={colors.text} size={22} />
            </TouchableOpacity>
            <Text style={styles.count} numberOfLines={1}>{t('selected', { count })}</Text>
            <TouchableOpacity
                testID={`${testIDPrefix}-all`}
                style={[styles.allChip, allChosen && styles.allChipChosen]}
                onPress={pressBelowOverlay(onToggleAll)}
                hitSlop={BUTTON_HIT_SLOP}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: allState === 'some' ? 'mixed' : allChosen }}
                accessibilityLabel={t('selectAll')}
            >
                <Text style={[styles.allText, allChosen && styles.allTextChosen]}>{t('selectAll')}</Text>
                {/* Web: a real switch under the finger, so the iPhone ticks like on the rows. */}
                <HapticPressOverlay
                    checked={allChosen}
                    tapTicks
                    onPress={onToggleAll}
                    onLongPress={onToggleAll}
                    label={t('selectAll')}
                />
            </TouchableOpacity>
            <TouchableOpacity
                testID={`${testIDPrefix}-delete`}
                style={[styles.deleteButton, nothingChosen && styles.disabled]}
                onPress={onDelete}
                disabled={nothingChosen}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityState={{ disabled: nothingChosen }}
                accessibilityLabel={t('common:delete')}
            >
                <TrashIcon color={colors.onPrimary} size={22} strokeWidth={2.2} />
            </TouchableOpacity>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    bar: {
        marginHorizontal: PAGE_PADDING,
        marginBottom: 12,
        height: BAR_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingLeft: 18,
        paddingRight: (BAR_HEIGHT - DELETE_SIZE) / 2,
        borderRadius: BAR_HEIGHT / 2,
        borderWidth: SMALL_EDGE_WIDTH + 2,
        borderColor: colors.edge,
        backgroundColor: colors.surface,
    },
    cancel: {
        paddingRight: 4,
    },
    count: {
        ...TEXT.button,
        flex: 1,
        color: colors.text,
    },
    allChip: {
        height: ALL_HEIGHT,
        paddingHorizontal: 16,
        borderRadius: ALL_HEIGHT / 2,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    allChipChosen: {
        backgroundColor: colors.primarySoft,
        borderColor: colors.primary,
    },
    allText: {
        ...TEXT.link,
        color: colors.text,
    },
    allTextChosen: {
        color: colors.primaryText,
    },
    disabled: {
        opacity: 0.4,
    },
    deleteButton: {
        width: DELETE_SIZE,
        height: DELETE_SIZE,
        borderRadius: DELETE_SIZE / 2,
        backgroundColor: colors.error,
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default SelectionBar;
