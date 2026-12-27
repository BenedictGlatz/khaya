/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { MutableRefObject, ReactElement, ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import BackButton from '@shared/BackButton';
import FadeFooter, { FADE_FOOTER_CLEARANCE } from '@shared/FadeFooter';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import type { PageView } from '../DayChoice';
import TopEdgeFade from './TopEdgeFade';

/** Room left and right of the sheet's content, inside its rim. */
export const STEP_PADDING = 15;

// Between the tabs and the content of a page without a header, which scrolls away under a fade: always the same.
const TABS_GAP = 4;
// How much of the page its buttons cover.
const FOOTER_HEIGHT = 100;
const SCROLL_THROTTLE_MS = 32;

/** Props of {@link StepPage}. */
export interface StepPageProps {
    /** Left out with the heading on a page whose tab says it all: then there is no header. */
    title?: string;
    /** In place of the title, such as the field that renames it. */
    heading?: ReactNode;
    /** Goes back to where it was opened from; left out on the page of a tab. */
    onBack?: () => void;
    /** The button on the right of the title. */
    action?: ReactNode;
    children: ReactNode;
    /** The buttons at the lower edge. */
    footer?: ReactNode;
    /** False while a row is dragged. */
    canScroll?: boolean;
    /** Where the page notes what of it is in sight. */
    view?: MutableRefObject<PageView | null>;
    testID: string;
}

/**
 * One page of the sheet: its title between the back arrow and a button, the content below, and buttons at the lower edge.
 * @param props - Component props, see {@link StepPageProps}
 * @returns The page
 */
const StepPage = ({ title, heading, onBack, action, children, footer, canScroll = true, view, testID }: StepPageProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const hasHeader = title !== undefined || heading !== undefined;
    const note = (seen: Partial<PageView>): void => {
        if (view) view.current = { scrolled: 0, height: 0, footer: footer ? FOOTER_HEIGHT : 0, ...view.current, ...seen };
    };
    return (
        <View style={styles.page} testID={testID}>
            {hasHeader ? (
                <View style={styles.header}>
                    {onBack ? <BackButton onPress={onBack} testID="plan-back" /> : null}
                    {heading ?? <Text style={styles.title} accessibilityRole="header" numberOfLines={1} testID="plan-title">{title}</Text>}
                    {action}
                </View>
            ) : null}
            <View style={[styles.page, hasHeader ? null : styles.belowTabs]}>
                <ScrollView
                    style={styles.page}
                    contentContainerStyle={[styles.content, { paddingBottom: footer ? FADE_FOOTER_CLEARANCE : MIN_TOUCH_TARGET }]}
                    scrollEnabled={canScroll}
                    onLayout={event => note({ height: event.nativeEvent.layout.height })}
                    onScroll={event => note({ scrolled: event.nativeEvent.contentOffset.y })}
                    scrollEventThrottle={SCROLL_THROTTLE_MS}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {children}
                </ScrollView>
                {hasHeader ? null : <TopEdgeFade />}
            </View>
            {footer ? <FadeFooter>{footer}</FadeFooter> : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    page: { flex: 1 },
    belowTabs: { marginTop: TABS_GAP },
    content: { flexGrow: 1 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: STEP_PADDING, paddingVertical: 6 },
    title: { ...TEXT.section, fontSize: 24, lineHeight: 29, flex: 1, color: colors.text },
});

export default StepPage;
