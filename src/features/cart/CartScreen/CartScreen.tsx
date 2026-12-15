import React, { useCallback, useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StatusBar, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import ConfirmModal from '@shared/ConfirmModal';
import CartSummary from '@features/cart/CartSummary';
import CartSectionGroup, { useSectionTitle } from '@features/cart/CartSectionGroup';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import { CartBagIcon, ShareIcon } from '../CartIcons';
import { shoppingListText } from '../shoppingListText';
import { shareText } from '@core/share';
import { CheckIcon } from '@shared/icons';
import { useShoppingCart } from './useShoppingCart';
import { styles } from './CartScreen.styles';
import strings from './CartScreen.i18n';
import { messageAlert } from '@core/utils/confirmAlert';
import { useDragReorder } from '@shared/useDragReorder';
import { usePauseTabSwipe } from '@navigation/usePauseTabSwipe';
import { UNSECTIONED_KEY } from '../shoppingList';

// Bottom padding of the list: room for the bottom nav, or less when the
// purchase footer already sits above it.
const LIST_PADDING_WITH_FOOTER = 16;
const LIST_PADDING_WITHOUT_FOOTER = 80;

/**
 * Shopping cart: what the meals planned for the next seven days need, minus
 * the stock, grouped by store section. Ticked items can be bought, which adds
 * their packages to the stock.
 * @returns Rendered cart screen
 */
const CartScreen = (): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const cart = useShoppingCart();
    const [confirmVisible, setConfirmVisible] = useState(false);
    const sectionTitle = useSectionTitle();
    const { reload } = cart;

    // A long press on a numbered section's header picks it up: the list folds to
    // its headers, and dragging puts the section at another place in the store's
    // order. Items without a section stay last.
    const numberedSections = cart.sections.filter(section => section.key !== UNSECTIONED_KEY);
    const otherSection = cart.sections.find(section => section.key === UNSECTIONED_KEY);
    const drag = useDragReorder(numberedSections.length, (fromIndex, toIndex) => {
        const sectionKey = numberedSections[fromIndex]?.key;
        const targetKey = numberedSections[toIndex]?.key;
        if (sectionKey === undefined || targetKey === undefined) return;
        cart.moveSectionTo(sectionKey, targetKey).then(saved => {
            if (!saved) messageAlert(t('common:error'), t('moveError'));
        });
    });
    const dragging = drag.draggedIndex !== null;
    // Web: a sideways twitch while dragging must not turn the tab.
    const tabSwipe = usePauseTabSwipe();
    useEffect(() => {
        if (dragging) tabSwipe.pause();
        else tabSwipe.resume();
    }, [dragging, tabSwipe]);

    useLoadWhenShown(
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
                    scrollEnabled={!dragging}
                >
                    <CartSummary
                        buyableCount={cart.buyableItems.length}
                        inStockCount={cart.inStockCount}
                        allChecked={cart.allBuyableChecked}
                        onToggleAll={cart.toggleAllChecked}
                    />
                    <View {...drag.panHandlers}>
                        {drag.order.map(index => {
                            const section = numberedSections[index];
                            if (!section) return null;
                            return (
                                <CartSectionGroup
                                    key={section.key}
                                    section={section}
                                    isChecked={cart.isChecked}
                                    onToggle={cart.toggleChecked}
                                    collapsed={dragging}
                                    pickedUp={drag.draggedIndex === index}
                                    onLongPress={() => drag.start(index)}
                                    onPressOut={drag.release}
                                    onLayout={drag.rowLayout(index)}
                                />
                            );
                        })}
                        {otherSection ? (
                            <CartSectionGroup
                                section={otherSection}
                                isChecked={cart.isChecked}
                                onToggle={cart.toggleChecked}
                                collapsed={dragging}
                            />
                        ) : null}
                    </View>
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
                            testID="cart-confirm"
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
        <SafeAreaView testID="screen-cart" edges={TAB_SCREEN_EDGES} style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar
                barStyle={isDarkMode ? 'light-content' : 'dark-content'}
                backgroundColor={colors.background}
            />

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

            <ConfirmModal
                visible={confirmVisible}
                title={t('confirmPurchaseTitle')}
                message={t('confirmPurchaseMessage', { count: cart.checkedItems.length })}
                onConfirm={handleConfirmPurchase}
                onCancel={() => setConfirmVisible(false)}
            />

        </SafeAreaView>
    );
};

export default CartScreen;
