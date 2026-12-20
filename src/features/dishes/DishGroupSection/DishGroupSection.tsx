import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { TEXT } from '@theme/typography';
import type { Dish } from '@core/storage/types';
import DishTile from '@features/dishes/DishTile';
import type { DishGroup } from '../dishGroups';

// Tiles side by side, and the room between them.
const COLUMNS = 2;
const TILE_GAP = 12;

/** Props of {@link DishGroupSection}. */
export interface DishGroupSectionProps {
    group: DishGroup;
    title: string;
    selecting: boolean;
    isSelected: (id: number) => boolean;
    onPressDish: (dish: Dish) => void;
    onLongPressDish: (dish: Dish) => void;
}

/**
 * One meal's dishes in the cookbook (#243): its name with how many there are,
 * then the dishes as tiles, two side by side.
 * @param props - Component props, see {@link DishGroupSectionProps}
 * @returns The section
 */
const DishGroupSection = ({ group, title, selecting, isSelected, onPressDish, onLongPressDish }: DishGroupSectionProps): ReactElement => {
    const { colors } = useTheme();

    // The tiles in rows of two; a last row of one keeps its tile half wide.
    const rows: Dish[][] = [];
    for (let index = 0; index < group.dishes.length; index += COLUMNS) {
        rows.push(group.dishes.slice(index, index + COLUMNS));
    }

    return (
        <View style={styles.section} testID={`dish-group-${group.key}`}>
            <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">{title}</Text>
                <Text style={[styles.count, { color: colors.textMuted }]}>{group.dishes.length}</Text>
            </View>
            {rows.map(row => (
                <View key={row.map(dish => dish.id).join('-')} style={styles.row}>
                    {row.map(dish => (
                        <View key={dish.id} style={styles.cell}>
                            <DishTile
                                dish={dish}
                                meal={group.key}
                                selecting={selecting}
                                checked={isSelected(dish.id)}
                                onPress={() => onPressDish(dish)}
                                onLongPress={() => onLongPressDish(dish)}
                            />
                        </View>
                    ))}
                    {row.length < COLUMNS ? <View style={styles.cell} /> : null}
                </View>
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    section: { gap: TILE_GAP },
    header: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
    title: { ...TEXT.section },
    count: { ...TEXT.link },
    row: { flexDirection: 'row', gap: TILE_GAP },
    cell: { flex: 1 },
});

export default DishGroupSection;
