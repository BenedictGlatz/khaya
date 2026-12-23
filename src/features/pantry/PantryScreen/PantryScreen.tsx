import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import CartScreen from '@features/cart/CartScreen';
import IngredientsScreen from '@features/ingredients/IngredientsScreen';
import { usePantryView } from './usePantryView';

/**
 * The pantry (#448, ADR 0048): the ingredients and the shopping list in one tab, one of them on
 * display. The other one stays mounted, so switching keeps its place and shows no empty page.
 * @returns Rendered pantry screen
 */
const PantryScreen = (): ReactElement => {
    const { view, selectView } = usePantryView();
    return (
        <View style={styles.fill} testID="screen-pantry">
            <View style={view === 'ingredients' ? styles.fill : styles.hidden}>
                <IngredientsScreen isShown={view === 'ingredients'} onSelectView={selectView} />
            </View>
            <View style={view === 'shopping' ? styles.fill : styles.hidden}>
                <CartScreen isShown={view === 'shopping'} onSelectView={selectView} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    fill: { flex: 1 },
    hidden: { display: 'none' },
});

export default PantryScreen;
