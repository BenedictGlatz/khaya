import React, { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { createLogger } from '@core/logger';
import { CartIcon } from '@features/cart/CartIcons';
import { loadShoppingItems } from '@features/cart/loadShoppingItems';
import IngredientsScreen from '@features/ingredients/IngredientsScreen';
import type { RootScreenProps } from '@navigation/types';
import BarButton from '@shared/BarButton';
import { ChevronRightIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import strings from './PantryScreen.i18n';

const logger = createLogger('PantryScreen');

/**
 * The pantry (ADR 0068): the ingredients, and above the bar a button to the shopping list, which says how much there is to buy.
 * @param props - Screen props from the navigator
 * @returns Rendered pantry screen
 */
const PantryScreen = ({ navigation }: RootScreenProps<'Pantry'>): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const [toBuy, setToBuy] = useState(0);
    // Whenever the ingredients are loaded: the stock may have changed, on this page or on the list.
    const countItems = useCallback((): void => {
        loadShoppingItems()
            .then(({ items }) => setToBuy(items.filter(item => item.packagesToBuy > 0).length))
            .catch((error: unknown) => logger.error('What is to buy could not be counted:', error));
    }, []);
    return (
        <View style={styles.fill} testID="screen-pantry">
            <IngredientsScreen onLoad={countItems} />
            <BarButton
                icon={<CartIcon color={colors.onPrimary} />}
                label={t('shopping')}
                detail={toBuy > 0 ? t('items', { count: toBuy }) : undefined}
                after={<ChevronRightIcon color={colors.onPrimary} size={20} strokeWidth={2.8} />}
                onPress={() => navigation.navigate('Shopping')}
                testID="pantry-shopping"
            />
        </View>
    );
};

const styles = StyleSheet.create({
    fill: { flex: 1 },
});

export default PantryScreen;
