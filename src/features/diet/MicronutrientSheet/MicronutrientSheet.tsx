/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { MICRONUTRIENT_KEYS } from '@core/constants/micronutrients';
import { micronutrientMeals, summarizeMicronutrients } from '@core/calculations';
import type { ReferencePerson } from '@core/calculations';
import type { DayMealPlan, Dish, Ingredient } from '@core/storage/types';
import BottomSheet from '@shared/BottomSheet';
import SegmentedControl from '@shared/SegmentedControl';
import SheetHeader from '@shared/SheetHeader';
import MicronutrientRow from './MicronutrientRow';
import strings from './MicronutrientSheet.i18n';

type Span = 'week' | 'day';

/** Props of {@link MicronutrientSheet}. */
export interface MicronutrientSheetProps {
    visible: boolean;
    /** The plans of the shown week's days. */
    week: readonly DayMealPlan[];
    /** The chosen day's plan. */
    day: DayMealPlan;
    dishes: readonly Dish[];
    ingredients: readonly Ingredient[];
    /** Whom the reference amounts are for. */
    person: ReferencePerson;
    onClose: () => void;
}

/**
 * The vitamins and minerals of the plan (#528, ADR 0076): the shown week's average per day, or the
 * chosen day, each nutrient against its reference amount, and how much of the food has no value.
 * @param props - Component props, see {@link MicronutrientSheetProps}
 * @returns The sheet
 */
const MicronutrientSheet = ({ visible, week, day, dishes, ingredients, person, onClose }: MicronutrientSheetProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [span, setSpan] = useState<Span>('week');

    // The planner renders on every tap; a closed sheet works nothing out.
    const summary = useMemo(
        () => (visible ? summarizeMicronutrients((span === 'week' ? week : [day]).map(micronutrientMeals), dishes, ingredients) : null),
        [visible, span, week, day, dishes, ingredients],
    );

    let content: ReactElement | null = null;
    if (summary && summary.dayCount === 0) {
        content = <Text style={styles.text}>{t('nothingPlanned')}</Text>;
    } else if (summary) {
        content = (
            <>
                <Text style={styles.text}>{span === 'week' ? t('average', { count: summary.dayCount }) : t('dayTotal')}</Text>
                {summary.mealsWithoutRecipe > 0
                    ? <Text style={styles.text}>{t('withoutRecipe', { count: summary.mealsWithoutRecipe })}</Text>
                    : null}
                <View>
                    {MICRONUTRIENT_KEYS.map(key => (
                        <MicronutrientRow
                            key={key}
                            nutrient={key}
                            sum={summary.nutrients[key]}
                            ingredientCount={summary.ingredientCount}
                            person={person}
                        />
                    ))}
                </View>
                <Text style={styles.text}>{t('note')}</Text>
                <Text style={styles.text}>{t('source')}</Text>
            </>
        );
    }

    return (
        <BottomSheet visible={visible} onClose={onClose} testID="micronutrient-sheet">
            <SheetHeader title={t('title')} onClose={onClose} closeTestID="micronutrient-sheet-close" />
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
                <SegmentedControl<Span>
                    options={[
                        { value: 'week', label: t('week'), testID: 'micronutrients-week' },
                        { value: 'day', label: t('day'), testID: 'micronutrients-day' },
                    ]}
                    selected={span}
                    onSelect={setSpan}
                    stretch
                />
                {content}
            </ScrollView>
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    scroll: {
        flexShrink: 1,
    },
    content: {
        paddingHorizontal: PAGE_PADDING,
        paddingBottom: 8,
        gap: 10,
    },
    text: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
});

export default MicronutrientSheet;
