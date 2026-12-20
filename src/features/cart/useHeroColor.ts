import { useTheme } from '@theme/ThemeContext';
import { mixColors } from '@theme/colorMix';
import { TAB_ROUTES } from '@shared/BottomNav';
import { useShownShare } from '@shared/pageTint';

/**
 * The colour of the shopping list's header and of its strip under the status
 * bar: the accent while the list is the page on display, blending into the
 * page's background as a swipe moves it away, in step with the strip iOS
 * draws under the status bar, so both look the same mid-swipe.
 * @returns The colour, as #rrggbb
 */
export const useHeroColor = (): string => {
    const { colors } = useTheme();
    const shown = useShownShare(TAB_ROUTES.cart);
    return mixColors(colors.background, colors.primary, shown);
};
