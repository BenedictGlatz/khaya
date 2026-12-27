/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import { figureColors } from '../WeeklySetsTile/figureColors';
import { IntroTarget } from '../PlanIntro';
import { STEP_PADDING } from './StepPage';
import strings from './PlanSheet.i18n';

/** The sheet's views, from left to right. */
export const TABS = ['plan', 'flow', 'muscles'] as const;
const STRIP_PADDING = 3;
const BADGE = 20;

/** One of the sheet's three views. */
export type PlanTab = typeof TABS[number];

/** Props of {@link PlanTabs}. */
export interface PlanTabsProps {
    current: PlanTab;
    /** Whether there is a plan to look at; without one there is only the list to make one in. */
    hasPlan: boolean;
    /** How many muscles are not at their best yet. */
    openMuscles: number;
    onTab: (tab: PlanTab) => void;
}

/**
 * The sheet's three views side by side: the plans, when the trainings are, and how well the muscles are covered.
 * @param props - Component props, see {@link PlanTabsProps}
 * @returns The strip
 */
const PlanTabs = ({ current, hasPlan, openMuscles, onTab }: PlanTabsProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    return (
        <View style={styles.strip} accessibilityRole="tablist" accessibilityLabel={t('title')}>
            {TABS.map(tab => {
                const isCurrent = tab === current;
                const badge = tab === 'muscles' && hasPlan && openMuscles > 0 ? openMuscles : null;
                const button = (
                    <Pressable
                        style={[styles.tab, isCurrent ? styles.current : null]}
                        onPress={withTapFeedback(() => onTab(tab))}
                        disabled={tab !== 'plan' && !hasPlan}
                        accessibilityRole="tab"
                        accessibilityLabel={badge === null ? undefined : t('openMuscles', { count: badge })}
                        aria-selected={isCurrent}
                        testID={`plan-tab-${tab}`}
                    >
                        <Text style={[styles.name, isCurrent ? styles.nameCurrent : null]} numberOfLines={1}>{t(`tab_${tab}`)}</Text>
                        {badge === null ? null : (
                            <View style={[styles.badge, { backgroundColor: figureColors(colors, isDarkMode).low.fill }]}>
                                <Text style={styles.number} testID="plan-tab-muscles-open">{badge}</Text>
                            </View>
                        )}
                        <HapticTap />
                    </Pressable>
                );
                return tab === 'muscles'
                    ? <IntroTarget key={tab} name="muscles" style={styles.wide}>{button}</IntroTarget>
                    : <View key={tab} style={styles.slot}>{button}</View>;
            })}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    strip: { flexDirection: 'row', marginHorizontal: STEP_PADDING, marginTop: 14, marginBottom: 6, padding: STRIP_PADDING, borderRadius: MIN_TOUCH_TARGET / 2 + STRIP_PADDING, backgroundColor: colors.background },
    slot: { flex: 1 },
    tab: { height: MIN_TOUCH_TARGET, borderRadius: MIN_TOUCH_TARGET / 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
    // Room for its number.
    wide: { flex: 1.25 },
    current: { backgroundColor: colors.edge },
    name: { ...TEXT.button, fontSize: 16, color: colors.textSecondary },
    nameCurrent: { color: colors.text },
    badge: { minWidth: BADGE, height: BADGE, borderRadius: BADGE / 2, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' },
    // Dark in both themes, as the badge is light in both.
    number: { ...TEXT.link, fontSize: 13, lineHeight: 17, color: '#2A1A05' },
});

export default PlanTabs;
