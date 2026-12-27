/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import BackButton from '@shared/BackButton';
import FadeFooter, { FADE_FOOTER_CLEARANCE } from '@shared/FadeFooter';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { TEXT } from '@theme/typography';

/** Room left and right of the sheet's content, inside its rim. */
export const STEP_PADDING = 15;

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
    testID: string;
}

/**
 * One page of the sheet: its title between the back arrow and a button, the content below, and buttons at the lower edge.
 * @param props - Component props, see {@link StepPageProps}
 * @returns The page
 */
const StepPage = ({ title, heading, onBack, action, children, footer, canScroll = true, testID }: StepPageProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    return (
        <View style={styles.page} testID={testID}>
            {title !== undefined || heading ? (
                <View style={styles.header}>
                    {onBack ? <BackButton onPress={onBack} testID="plan-back" /> : null}
                    {heading ?? <Text style={styles.title} accessibilityRole="header" numberOfLines={1} testID="plan-title">{title}</Text>}
                    {action}
                </View>
            ) : null}
            <ScrollView
                style={styles.page}
                contentContainerStyle={{ paddingBottom: footer ? FADE_FOOTER_CLEARANCE : MIN_TOUCH_TARGET }}
                scrollEnabled={canScroll}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                {children}
            </ScrollView>
            {footer ? <FadeFooter>{footer}</FadeFooter> : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    page: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: STEP_PADDING, paddingVertical: 6 },
    title: { ...TEXT.section, fontSize: 24, lineHeight: 29, flex: 1, color: colors.text },
});

export default StepPage;
