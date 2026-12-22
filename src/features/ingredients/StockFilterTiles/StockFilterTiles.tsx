/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import strings from './StockFilterTiles.i18n';

/** Which ingredients the list shows: all, those running low, or the empty ones. */
export type StockFilter = 'all' | 'low' | 'empty';

const TILE_RADIUS = 22;

/** Props of {@link StockFilterTiles}. */
export interface StockFilterTilesProps {
    counts: Record<StockFilter, number>;
    selected: StockFilter;
    onSelect: (filter: StockFilter) => void;
}

/**
 * Three counts above the ingredient list (#243): all ingredients, those with
 * less than a package left, and the empty ones. Each is a filter; a tap on the
 * chosen one other than All goes back to All.
 * @param props - Component props, see {@link StockFilterTilesProps}
 * @returns The row of tiles
 */
const StockFilterTiles = ({ counts, selected, onSelect }: StockFilterTilesProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const filters: StockFilter[] = ['all', 'low', 'empty'];

    return (
        <View style={styles.row}>
            {filters.map(filter => {
                const isSelected = filter === selected;
                return (
                    <TouchableOpacity
                        key={filter}
                        style={[styles.tile, isSelected ? styles.tileSelected : null]}
                        onPress={() => onSelect(isSelected ? 'all' : filter)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        testID={`ingredients-filter-${filter}`}
                    >
                        <Text style={[styles.count, filter === 'all' ? null : styles.countWarning]}>{counts[filter]}</Text>
                        <Text style={styles.label} numberOfLines={1} adjustsFontSizeToFit>{filter === 'all' ? t('all', { count: counts.all }) : t(filter)}</Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: { flexDirection: 'row', gap: 10 },
    tile: {
        flex: 1,
        borderRadius: TILE_RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.line,
        backgroundColor: colors.surface,
        paddingHorizontal: 12,
        paddingVertical: 10,
    },
    tileSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    count: { fontFamily: FONT_FAMILY.display700, fontSize: 28, lineHeight: 32, color: colors.text },
    countWarning: { color: colors.warningText },
    label: { fontFamily: FONT_FAMILY.body800, fontSize: 13, color: colors.textSecondary },
});

export default StockFilterTiles;
