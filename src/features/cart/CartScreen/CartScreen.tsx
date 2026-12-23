import React, { useCallback, useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StatusBar, ScrollView, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { setRouteTint } from '@shared/pageTint';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import ConfirmModal from '@shared/ConfirmModal';
import Button from '@shared/Button';
import Card from '@shared/Card';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import EmptyState from '@shared/EmptyState';
import PantryHeader from '@features/pantry/PantryHeader';
import type { PantryViewProps } from '@features/pantry/pantryView';
import CartHero, { CartStatusStrip } from '@features/cart/CartHero';
import { useHeldSectionInPlace } from './useHeldSectionInPlace';
import CartItemRow from '@features/cart/CartItemRow';
import InStockList from '@features/cart/InStockList';
import CartSectionGroup, { CartGroupHeader, useSectionTitle } from '@features/cart/CartSectionGroup';
import { formatEuro } from '@core/utils/money';
import { shoppingListText } from '../shoppingListText';
import { shareText } from '@core/share';
import { CheckIcon } from '@shared/icons';
import { useShoppingCart } from './useShoppingCart';
import { styles } from './CartScreen.styles';
import strings from './CartScreen.i18n';
import { messageAlert } from '@core/utils/confirmAlert';
import { useDragReorder } from '@shared/useDragReorder';
import { SIDE_EDGES } from '@navigation/tabScreenEdges';
import { usePauseTabSwipe } from '@navigation/usePauseTabSwipe';
import { UNSECTIONED_KEY } from '@core/calculations';
import TopFade from '@shared/TopFade';

// Bottom padding of the list: room for the bottom nav, or less when the
// purchase footer already sits above it.
// The first child of the list, the header with its link, sticks to the top (#343).
const STICKY_HEADER = [0];
const LIST_PADDING_WITH_FOOTER = 16;
const LIST_PADDING_WITHOUT_FOOTER = 40;
// Above the switch of the empty list, as on the other tabs.
const HEADER_GAP = 16;

// The pantry's route in the tab pager, under which the list asks for its tint.
const PANTRY_ROUTE = 'Pantry';

/**
 * The shopping list, a view of the pantry (#243, #448): what the meals planned for the next seven days need,
 * minus the stock. An accent card says what it costs; one card lists what is
 * left to buy by store section, and what is ticked as in the cart; what the
 * stock covers is folded below. Ticked items can be bought, which adds their
 * packages to the stock.
 * @param props - Component props, see {@link PantryViewProps}
 * @returns Rendered cart screen
 */
const CartScreen = ({ isShown = true, onSelectView }: PantryViewProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t, language } = useTranslations(strings);
    const navigation = useNavigation();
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
            if (!saved) messageAlert(t('common:error'), t('moveError'), 'warning');
        });
    });
    const dragging = drag.draggedIndex !== null;
    // A section held in a scrolled list stays under the finger while the list folds (#268).
    const heldInPlace = useHeldSectionInPlace(dragging);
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
        isShown,
    );

    // The hero runs up under the status bar. The cart needs no dark fade there:
    // it draws none while the hero shows, and the strip under the status bar is
    // painted in the hero's colour instead (`CartStatusStrip`).
    const insets = useSafeAreaInsets();
    const topInset = insets.top + TOP_FADE_HEIGHT;
    const showsHero = cart.items.length > 0;
    // iOS tints the status bar's edge from the page, not from the app: in the
    // green while the list's header shows, so no dark band fades into it.
    const heroColor = showsHero && isShown ? colors.primary : null;
    // The tab bar applies it while the pantry is the page the pager shows.
    useEffect(() => {
        setRouteTint(PANTRY_ROUTE, heroColor);
        return () => setRouteTint(PANTRY_ROUTE, null);
    }, [heroColor]);

    const handleConfirmPurchase = async (): Promise<void> => {
        setConfirmVisible(false);
        const saved = await cart.purchaseChecked();
        if (!saved) {
            messageAlert(t('common:error'), t('stockUpdateError'), 'warning');
        }
    };

    // Sends what is left to buy as text. Called straight from the tap, since
    // browsers only open their share sheet or touch the clipboard then.
    const handleShare = async (): Promise<void> => {
        const heading = cart.dateRange ? `${t('title')} ${cart.dateRange}` : t('title');
        const outcome = await shareText(shoppingListText(heading, cart.sections, sectionTitle));
        if (outcome === 'copied') {
            messageAlert(t('copiedTitle'), t('copiedMessage'), 'check');
        } else if (outcome === 'failed') {
            messageAlert(t('common:error'), t('shareError'), 'warning');
        }
    };


    const hasCheckedItems = cart.checkedItems.length > 0;
    // What is left to put in the cart, by section; what is in it, in a group of its own.
    const openSections = numberedSections.concat(otherSection ? [otherSection] : [])
        .map(section => ({ ...section, items: section.items.filter(item => item.packagesToBuy > 0 && !cart.isChecked(item.id)) }))
        .filter(section => section.items.length > 0);
    const openNumbered = openSections.filter(section => section.key !== UNSECTIONED_KEY);
    const openOther = openSections.find(section => section.key === UNSECTIONED_KEY);
    const inStockItems = cart.items.filter(item => item.packagesToBuy === 0);
    let totalCost = 0;
    for (const item of cart.buyableItems) {
        totalCost += item.estimatedCost;
    }

    const renderContent = (): ReactElement => {
        // Loading again keeps the list there is, so it does not blink.
        if (cart.items.length === 0) {
            return (
                <View style={[styles.empty, { paddingTop: topInset + HEADER_GAP }]}>
                    <PantryHeader view="shopping" onSelectView={onSelectView} />
                    {cart.loading ? (
                        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('common:loading')}</Text>
                    ) : (
                        <EmptyState
                            title={t('nothingToBuy')}
                            message={t('nothingToBuySubtitle')}
                            actionLabel={t('toPlanner')}
                            onAction={() => navigation.navigate('Tabs', { screen: 'Diet' })}
                            actionTestID="cart-to-planner"
                        />
                    )}
                </View>
            );
        }

        return (
            <>
                <ScrollView
                    testID="cart-list"
                    style={styles.scrollView}
                    contentContainerStyle={[
                        styles.scrollContent,
                        { paddingBottom: hasCheckedItems ? LIST_PADDING_WITH_FOOTER : LIST_PADDING_WITHOUT_FOOTER },
                        { minHeight: heldInPlace.minContentHeight },
                    ]}
                    onContentSizeChange={heldInPlace.onContentSizeChange}
                    showsVerticalScrollIndicator={false}
                    scrollEnabled={!dragging}
                    stickyHeaderIndices={STICKY_HEADER}
                >
                    {/* The header and its link stay at the top while the list scrolls under them (#343). */}
                    <View style={{ backgroundColor: colors.background }} testID="cart-sticky-header">
                        <CartHero
                            onSelectView={onSelectView}
                            dateRange={cart.dateRange}
                            totalCost={totalCost}
                            itemCount={cart.buyableItems.length}
                            checkedCount={cart.checkedItems.length}
                            onShare={cart.buyableItems.length > 0 ? handleShare : undefined}
                            topInset={topInset}
                        />
                        {cart.buyableItems.length > 0 ? (
                            <TouchableOpacity style={styles.selectAll} onPress={withTapFeedback(cart.toggleAllChecked)} accessibilityRole="button" testID="cart-select-all">
                                <Text style={[styles.selectAllText, { color: colors.primaryText }]}>
                                    {cart.allBuyableChecked ? t('deselectAll') : t('selectAll')}
                                </Text>
                                <HapticTap />
                            </TouchableOpacity>
                        ) : null}
                    </View>
                    {heldInPlace.spaceAbove > 0 ? <View style={{ height: heldInPlace.spaceAbove }} /> : null}
                    {cart.buyableItems.length > 0 ? (
                        <Card style={styles.listCard}>
                            <View {...drag.panHandlers}>
                                {openNumbered.map((section, index) => (
                                    <CartSectionGroup
                                        key={section.key}
                                        section={section}
                                        isChecked={cart.isChecked}
                                        onToggle={cart.toggleChecked}
                                        collapsed={dragging}
                                        pickedUp={drag.draggedIndex === index}
                                        onLongPress={() => {
                                            heldInPlace.hold(index);
                                            drag.start(index);
                                        }}
                                        onPressOut={drag.release}
                                        onPressIn={drag.pressIn}
                                        onLayout={event => {
                                            drag.rowLayout(index)(event);
                                            heldInPlace.rowLayout(index)(event);
                                        }}
                                        motion={drag.rowMotion(index)}
                                    />
                                ))}
                                {openOther ? (
                                    <CartSectionGroup
                                        section={openOther}
                                        isChecked={cart.isChecked}
                                        onToggle={cart.toggleChecked}
                                        collapsed={dragging}
                                    />
                                ) : null}
                            </View>
                            {hasCheckedItems && !dragging ? (
                                <View testID="cart-in-cart">
                                    <CartGroupHeader title={t('inCart')} note={String(cart.checkedItems.length)} />
                                    {cart.checkedItems.map(item => (
                                        <CartItemRow key={item.id} item={item} checked onToggle={cart.toggleChecked} />
                                    ))}
                                </View>
                            ) : null}
                        </Card>
                    ) : null}
                    {inStockItems.length > 0 ? <InStockList items={inStockItems} /> : null}
                </ScrollView>

                {hasCheckedItems ? (
                    <View style={styles.footer}>
                        <Button
                            title={`${t('confirmPurchase')} · ${formatEuro(cart.totalCheckedCost, language)}`}
                            icon={<CheckIcon color={colors.onPrimary} size={20} strokeWidth={2.6} />}
                            onPress={() => setConfirmVisible(true)}
                            haptic
                            testID="cart-confirm"
                        />
                    </View>
                ) : null}
            </>
        );
    };

    return (
        // Only the sides: the hero runs up under the status bar and pads its own top.
        <SafeAreaView testID="screen-cart" edges={SIDE_EDGES} style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar
                barStyle={isDarkMode ? 'light-content' : 'dark-content'}
                backgroundColor={colors.background}
            />

            {renderContent()}

            {/* The strip under the status bar keeps the hero's colour while the list scrolls under it. */}
            {showsHero ? (
                <CartStatusStrip height={insets.top} />
            ) : null}

            <ConfirmModal
                visible={confirmVisible}
                icon={<CheckIcon color={colors.primaryText} size={24} strokeWidth={2.6} />}
                title={t('confirmPurchaseTitle')}
                message={t('confirmPurchaseMessage', { count: cart.checkedItems.length })}
                onConfirm={handleConfirmPurchase}
                onCancel={() => setConfirmVisible(false)}
            />

            {/* Under the status bar: the list's green header runs up to the edge; without it, content fades out there. */}
            {showsHero ? null : <TopFade />}
        </SafeAreaView>
    );
};

export default CartScreen;
