import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { CloseIcon, TrashIcon } from '@shared/icons';
import HapticPressOverlay, { pressBelowOverlay } from '@shared/HapticPressOverlay';
import SelectionCheckbox from '@shared/SelectionCheckbox';
import type { SelectionState } from '@shared/useSelection';
import { FLOATING_BUTTON_BOTTOM } from '@core/constants';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import strings from './SelectionBar.i18n';

/** Props of {@link SelectionBar}. */
export interface SelectionBarProps {
    /** How many items are chosen. */
    count: number;
    /** Ends the selection without changing anything. */
    onCancel: () => void;
    /** How many of the items the list shows are chosen; drawn as the "All" box. */
    allState: SelectionState;
    /** Chooses every item the list shows, or lets them all go when all are chosen. */
    onToggleAll: () => void;
    /** Removes the chosen items; the screen asks first. Disabled while none is chosen. */
    onDelete: () => void;
    /** Prefix of the bar's test handles: `<prefix>-delete`, `<prefix>-cancel`, `<prefix>-all`. */
    testIDPrefix: string;
}

const BUTTON_HIT_SLOP = { top: 10, bottom: 10, left: 10, right: 10 };

/**
 * What a list shows at its bottom while several items are chosen: a bar with
 * a cross that ends the selection, how many are chosen and "All", and in the
 * place of the round + button a round red Delete button with a bin.
 *
 * "All" is a tri-state checkbox drawn like the rows' boxes, so it reads as
 * their group: empty when none of the shown items is chosen, outlined with a
 * minus when some are, filled when all are. A tap chooses all unless all are
 * chosen, then lets them all go.
 * @param props - Component props, see {@link SelectionBarProps}
 * @returns The bar
 */
const SelectionBar = ({ count, allState, onCancel, onToggleAll, onDelete, testIDPrefix }: SelectionBarProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const allChosen = allState === 'all';
    const nothingChosen = count === 0;

    return (
        <>
            <View style={[styles.bar, { backgroundColor: colors.surface, borderColor: colors.edge }]}>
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
                <TouchableOpacity
                    testID={`${testIDPrefix}-all`}
                    style={styles.allButton}
                    onPress={pressBelowOverlay(onToggleAll)}
                    hitSlop={BUTTON_HIT_SLOP}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: allState === 'some' ? 'mixed' : allChosen }}
                    accessibilityLabel={t('selectAll')}
                >
                    <SelectionCheckbox checked={allChosen} mixed={allState === 'some'} testID={`${testIDPrefix}-all-box`} />
                    <Text style={[styles.allText, { color: colors.text }]}>{t('selectAll')}</Text>
                    {/* Web: a real switch under the finger, so the iPhone ticks like on the rows. */}
                    <HapticPressOverlay
                        checked={allChosen}
                        tapTicks
                        onPress={onToggleAll}
                        onLongPress={onToggleAll}
                        label={t('selectAll')}
                    />
                </TouchableOpacity>
            </View>
            {/* Round and in the place of the + button, red with a bin. */}
            <TouchableOpacity
                testID={`${testIDPrefix}-delete`}
                style={[styles.deleteButton, { backgroundColor: colors.error }, nothingChosen && styles.disabled]}
                onPress={onDelete}
                disabled={nothingChosen}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityState={{ disabled: nothingChosen }}
                accessibilityLabel={t('common:delete')}
            >
                <TrashIcon color={colors.onPrimary} size={26} strokeWidth={2.2} />
            </TouchableOpacity>
        </>
    );
};

// The round button matches the + button it replaces.
const ROUND_BUTTON_SIZE = 56;
const SIDE_MARGIN = PAGE_PADDING;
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
        borderWidth: SMALL_EDGE_WIDTH,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    count: {
        ...TEXT.button,
        flex: 1,
    },
    allButton: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    allText: {
        ...TEXT.link,
    },
    disabled: {
        opacity: 0.4,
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
