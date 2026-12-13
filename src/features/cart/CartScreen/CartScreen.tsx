import React, { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StatusBar, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import BottomNav, { TAB_ROUTES } from '@shared/BottomNav';
import type { TabId } from '@shared/BottomNav';
import ConfirmModal from '@shared/ConfirmModal';
import CartSummary from '@features/cart/CartSummary';
import CartSectionGroup, { useSectionTitle } from '@features/cart/CartSectionGroup';
import type { RootScreenProps } from '@navigation/types';
import { CartBagIcon, ShareIcon } from '../CartIcons';
import { shoppingListText } from '../shoppingListText';
import { shareText } from '@core/share';
import { CheckIcon } from '@shared/icons';
import { useShoppingCart } from './useShoppingCart';
import { styles } from './CartScreen.styles';
import strings from './CartScreen.i18n';
import { messageAlert } from '@core/utils/confirmAlert';
import TabSwipeArea from '@shared/TabSwipeArea';

// Bottom padding of the list: room for the bottom nav, or less when the
// purchase footer already sits above it.
const LIST_PADDING_WITH_FOOTER = 16;
const LIST_PADDING_WITHOUT_FOOTER = 80;

/**
 * Shopping cart: what the meals planned for the next seven days need, minus
 * the stock, grouped by store section. Ticked items can be bought, which adds
 * their packages to the stock.
 * @param props - Screen props from the navigator
 * @returns Rendered cart screen
 */
const CartScreen = ({ navigation }: RootScreenProps<'Cart'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const cart = useShoppingCart();
    const [confirmVisible, setConfirmVisible] = useState(false);
    const sectionTitle = useSectionTitle();
    const { reload } = cart;

    useFocusEffect(
        useCallback(() => {
            reload();
        }, [reload]),
    );

    const handleConfirmPurchase = async (): Promise<void> => {
        setConfirmVisible(false);
        const saved = await cart.purchaseChecked();
        if (!saved) {
            messageAlert(t('common:error'), t('stockUpdateError'));
        }
    };

    // Sends what is left to buy as text. Called straight from the tap, since
    // browsers only open their share sheet or touch the clipboard then.
    const handleShare = async (): Promise<void> => {
        const heading = cart.dateRange ? `${t('title')} ${cart.dateRange}` : t('title');
        const outcome = await shareText(shoppingListText(heading, cart.sections, sectionTitle));
        if (outcome === 'copied') {
            messageAlert(t('copiedTitle'), t('copiedMessage'));
        } else if (outcome === 'failed') {
            messageAlert(t('common:error'), t('shareError'));
        }
    };

    const handleTabPress = (tabId: TabId): void => {
        if (tabId !== 'cart') {
            navigation.navigate(TAB_ROUTES[tabId]);
        }
    };

    const hasCheckedItems = cart.checkedItems.length > 0;

    const renderContent = (): ReactElement => {
        if (cart.loading) {
            return (
                <View style={styles.emptyContainer}>
                    <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>{t('common:loading')}</Text>
                </View>
            );
        }

        if (cart.items.length === 0) {
            return (
                <View style={styles.emptyContainer}>
                    <CartBagIcon color={colors.textMuted} />
                    <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('nothingToBuy')}</Text>
                    <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                        {t('nothingToBuySubtitle')}
                    </Text>
                </View>
            );
        }

        return (
            <>
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={[
                        styles.scrollContent,
                        { paddingBottom: hasCheckedItems ? LIST_PADDING_WITH_FOOTER : LIST_PADDING_WITHOUT_FOOTER },
                    ]}
                    showsVerticalScrollIndicator={false}
                >
                    <CartSummary
                        buyableCount={cart.buyableItems.length}
                        inStockCount={cart.inStockCount}
                        allChecked={cart.allBuyableChecked}
                        onToggleAll={cart.toggleAllChecked}
                    />
                    {cart.sections.map(section => (
                        <CartSectionGroup
                            key={section.key}
                            section={section}
                            isChecked={cart.isChecked}
                            onToggle={cart.toggleChecked}
                        />
                    ))}
                </ScrollView>

                {hasCheckedItems ? (
                    <View style={[styles.footer, { backgroundColor: colors.background }]}>
                        <View>
                            <Text style={[styles.footerLabel, { color: colors.textSecondary }]}>
                                {t('selected', { count: cart.checkedItems.length })}
                            </Text>
                            <Text style={[styles.footerTotal, { color: colors.text }]}>
                                {t('total', { amount: cart.totalCheckedCost.toFixed(2) })}
                            </Text>
                        </View>
                        <TouchableOpacity
                            style={[styles.confirmButton, { backgroundColor: colors.primary }]}
                            onPress={() => setConfirmVisible(true)}
                            activeOpacity={0.8}
                        >
                            <CheckIcon color={colors.onPrimary} size={18} strokeWidth={2.5} />
                            <Text style={[styles.confirmButtonText, { color: colors.onPrimary }]}>
                                {t('confirmPurchase')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                ) : null}
            </>
        );
    };

    return (
        <SafeAreaView testID="screen-cart" style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar
                barStyle={isDarkMode ? 'light-content' : 'dark-content'}
                backgroundColor={colors.background}
            />

            <TabSwipeArea activeTab="cart" onTabPress={handleTabPress}>
                <View style={styles.header}>
                    <Text style={[styles.headerTitle, { color: colors.text }]}>{t('title')}</Text>
                    {cart.dateRange ? (
                        <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>{cart.dateRange}</Text>
                    ) : null}
                    {cart.buyableItems.length > 0 ? (
                        <TouchableOpacity
                            testID="cart-share"
                            style={styles.shareButton}
                            onPress={handleShare}
                            accessibilityRole="button"
                            accessibilityLabel={t('share')}
                            hitSlop={8}
                        >
                            <ShareIcon color={colors.text} />
                        </TouchableOpacity>
                    ) : null}
                </View>

                {renderContent()}
            </TabSwipeArea>

            <ConfirmModal
                visible={confirmVisible}
                title={t('confirmPurchaseTitle')}
                message={t('confirmPurchaseMessage', { count: cart.checkedItems.length })}
                onConfirm={handleConfirmPurchase}
                onCancel={() => setConfirmVisible(false)}
            />

            <BottomNav activeTab="cart" onTabPress={handleTabPress} />
        </SafeAreaView>
    );
};

export default CartScreen;
