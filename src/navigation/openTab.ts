import { TAB_ROUTES } from '@shared/BottomNav';
import type { TabId } from '@shared/BottomNav';
import { sideOfTab, slideTowards } from './slideDirection';
import type { TabRouteName } from './types';

/** The part of a screen's navigation that opens a tab. */
export interface TabsNavigation {
    popTo: (name: 'Tabs', params: { screen: TabRouteName }) => void;
}

/**
 * For the bottom bar while a page covers the tabs (the settings, the profile): opens a tab by going back to the tabs underneath, not to a second set of them on top. The screen slides
 * away so that the tab comes in from the side it lies on.
 * @param navigation - The root stack's navigation
 * @param activeTab - The tab the page was opened from, highlighted in the bar
 * @returns The bar's `onTabPress`
 */
export const tabOpener = (navigation: TabsNavigation, activeTab: TabId) =>
    (tabId: TabId, order: readonly TabId[]): void => {
        slideTowards(sideOfTab(order, activeTab, tabId));
        navigation.popTo('Tabs', { screen: TAB_ROUTES[tabId] });
    };
