import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { SCREEN_SLIDE_MS } from '@core/constants';
import BottomNav from '@shared/BottomNav';
import type { TabId } from '@shared/BottomNav';
import { SuctionPiece } from '@features/dashboard/ChameleonLick';
import { useReducedMotion } from '@shared/useReducedMotion';
import { tabOpener } from './openTab';
import type { TabsNavigation } from './openTab';
import { usePagerBar } from './pagerBar';
import type { BarPlace } from './barPlace';

/** Props of {@link BottomBar}. */
export interface BottomBarProps {
    place: BarPlace;
    /** The root stack's navigation, to get from a covering page back to the tabs. */
    navigation: TabsNavigation;
}

/**
 * The one bottom bar, above all pages (ADR 0043): pages slide under it while it stands still.
 * Pages leave room for it with `BottomBarSpace`.
 * @param props - Component props, see {@link BottomBarProps}
 * @returns The bar, or nothing before there are tabs
 */
const BottomBar = ({ place, navigation }: BottomBarProps): ReactElement | null => {
    const bar = usePagerBar();
    const reducedMotion = useReducedMotion();
    // From a covering page the pager turns to the tab without a motion of its own, so
    // the accent circle is moved here for as long as the page slides away.
    const [glide, setGlide] = useState<Animated.Value | null>(null);

    if (place === 'hidden' || !bar) return null;

    const openFromCover = (tabId: TabId, order: readonly TabId[]): void => {
        const from = order.indexOf(bar.activeTab);
        const to = order.indexOf(tabId);
        if (from !== to && !reducedMotion) {
            const circle = new Animated.Value(from);
            setGlide(circle);
            Animated.timing(circle, { toValue: to, duration: SCREEN_SLIDE_MS, easing: Easing.out(Easing.cubic), useNativeDriver: false })
                .start(() => setGlide(null));
        }
        tabOpener(navigation, bar.activeTab)(tabId, order);
    };

    return (
        <View pointerEvents="box-none" style={styles.overPages}>
            <SuctionPiece>
                <BottomNav
                    activeTab={bar.activeTab}
                    onTabPress={place === 'covered' ? openFromCover : bar.openTab}
                    onOrderChange={bar.onOrderChange}
                    indicatorPosition={glide ?? bar.position}
                />
            </SuctionPiece>
        </View>
    );
};

const styles = StyleSheet.create({
    overPages: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
    },
});

export default BottomBar;
