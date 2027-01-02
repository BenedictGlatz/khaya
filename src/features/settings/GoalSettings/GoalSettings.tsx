/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import i18n from '@i18n/i18n';
import { DEFAULT_PHASE_PERCENTS } from '@core/calculations';
import { RECOMMENDED_PROTEIN_PER_KG } from '@core/constants';
import type { GoalPhase } from '@core/calculations';
import Button from '@shared/Button';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import Stepper from '@shared/Stepper';
import { ChameleonAvatar } from '@shared/Chameleon';
import PhaseCard from '@features/settings/PhaseCard';
import CaloriePreview from '@features/settings/CaloriePreview';
import RefeedSection from '@features/settings/RefeedSection';
import SmartTrackerSection from '@features/settings/SmartTrackerSection';
import { resolveRangeLimiter, sliderPercent, stepPhasePercent, stepRangeLimiter } from '@features/settings/phaseSettings';
import type { AdjustablePhase } from '@features/settings/phaseSettings';
import { createSettingsStyles, settingsPageStyles } from '@features/settings/settingsStyles';
import type { SettingsState } from '@features/settings/SettingsScreen/useSettings';
import strings from './GoalSettings.i18n';
import SettingHint from '@shared/SettingHint';
import StudyNote from '@shared/StudyNote';

// Maintenance is shown as a share of the TDEE: 100 % plus its fixed offset.
const FULL_PERCENT = 100;
const ADJUSTABLE_PHASES: AdjustablePhase[] = ['bulk', 'cut'];
const PROTEIN_PHASES: GoalPhase[] = ['bulk', 'maintenance', 'cut'];
// The round frame beside the name, and the chameleon in it, 66 % of its width.
const AVATAR = 64;
const FIGURE_WIDTH = 42;

/** Who the page is about, for its top card. */
export interface GoalProfileSummary {
    name: string;
    /** Current weight in kg, or null before the first weigh-in. */
    weight: number | null;
    /** Height in cm, or null while the profile has none. */
    height: number | null;
    /** The phase the user is in, marked on its tile and in the preview. */
    phase: GoalPhase;
    /** The running phase has a goal of its own (#611), so the general values do not count for it. */
    hasOwnGoal?: boolean;
}

/** Props of {@link GoalSettings}. */
export interface GoalSettingsProps {
    /** The stored settings, for the phase adjustments and the TDEE. */
    settings: SettingsState;
    profile: GoalProfileSummary;
    /** Opens the profile form. */
    onEditProfile: () => void;
}

/**
 * The profile and goals page (#243): a card with the user and a button to edit
 * the profile, the bulk and cut adjustments with − and +, the calorie preview,
 * the allowed deviation of each phase, and the protein per kg of each phase
 * with its recommended range (#323).
 * @param props - Component props, see {@link GoalSettingsProps}
 * @returns The rendered page
 */
const GoalSettings = ({ settings, profile, onEditProfile }: GoalSettingsProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors);

    // The percent shown: what was last chosen, even before storing it finished.
    const percentOf = (phase: AdjustablePhase): number => sliderPercent(phase, settings.percentTexts[phase], settings.phasePercents[phase]);
    const stepPercent = (phase: AdjustablePhase, direction: 1 | -1): void => {
        const next = stepPhasePercent(phase, percentOf(phase), direction);
        settings.setPercentText(phase, String(next));
        void settings.commitPercent(phase, next);
    };
    const stepRange = (phase: AdjustablePhase, direction: 1 | -1): void => {
        const next = String(stepRangeLimiter(resolveRangeLimiter(phase, settings.rangeTexts[phase]), direction));
        settings.setRangeText(phase, next);
        void settings.commitRange(phase, next);
    };

    // Grams per kg with one decimal, in the user's language.
    const perKg = (value: number): string =>
        value.toLocaleString(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

    const facts = [
        profile.weight !== null ? `${profile.weight.toLocaleString(i18n.language)} ${t('common:kg')}` : null,
        profile.height !== null ? `${profile.height} cm` : null,
    ].filter(fact => fact !== null).join(' · ');

    return (
        <View>
            <Card style={[styles.profile, settingsPageStyles.section]}>
                <View style={styles.avatar}><ChameleonAvatar width={FIGURE_WIDTH} color={colors.primary} /></View>
                <View style={styles.who}>
                    <Text style={styles.name} numberOfLines={1}>{profile.name}</Text>
                    {facts ? <Text style={styles.facts}>{facts}</Text> : null}
                </View>
                <Button title={t('editProfile')} onPress={onEditProfile} variant="secondary" compact testID="goals-edit-profile" />
            </Card>

            <View style={settingsPageStyles.section}>
                <SectionHeader title={t('calorieGoalAdjustments')} />
                <Card style={styles.phases}>
                    {ADJUSTABLE_PHASES.map(phase => (
                        <PhaseCard
                            key={phase}
                            phase={phase}
                            percent={percentOf(phase)}
                            tdee={settings.tdee}
                            active={profile.phase === phase}
                            onStep={direction => stepPercent(phase, direction)}
                        />
                    ))}
                    {profile.hasOwnGoal ? <Text style={styles.note} testID="goals-own-goal">{t('ownGoal')}</Text> : null}
                    <SettingHint style={styles.note}>
                        {t('maintenanceDescription', { percent: FULL_PERCENT + DEFAULT_PHASE_PERCENTS.maintenance })}
                    </SettingHint>
                    <StudyNote topic="phaseCalories" />
                </Card>
            </View>

            {settings.tdee !== null ? (
                <CaloriePreview tdee={settings.tdee} phasePercents={settings.phasePercents} activePhase={profile.phase} />
            ) : null}

            <SmartTrackerSection settings={settings} />

            <RefeedSection isOn={settings.refeedOn} onChange={settings.setRefeedOn} />

            <View style={settingsPageStyles.section}>
                <SectionHeader title={t('rangeLimiter')} />
                <Card style={settingsPageStyles.rowsCard}>
                    <SettingHint style={[shared.cardRowHint, styles.rangeHint]}>{t('rangeLimiterDescription')}</SettingHint>
                    {ADJUSTABLE_PHASES.map((phase, index) => (
                        <View key={phase} style={[shared.cardRow, shared.cardRowInline, index > 0 ? shared.cardRowDivider : null]}>
                            <Text style={[shared.cardRowTitle, shared.cardRowText]}>{t(phase)}</Text>
                            <Stepper
                                value={String(resolveRangeLimiter(phase, settings.rangeTexts[phase]))}
                                unit={t('common:kcal')}
                                onDecrease={() => stepRange(phase, -1)}
                                onIncrease={() => stepRange(phase, 1)}
                                decreaseLabel={t('rangeLess', { phase: t(phase) })}
                                increaseLabel={t('rangeMore', { phase: t(phase) })}
                                testID={`range-${phase}`}
                            />
                        </View>
                    ))}
                </Card>
            </View>

            <View style={settingsPageStyles.section}>
                <SectionHeader title={t('protein')} />
                <Card style={settingsPageStyles.rowsCard}>
                    <SettingHint style={[shared.cardRowHint, styles.rangeHint]}>{t('proteinDescription')}</SettingHint>
                    <StudyNote topic="protein" style={styles.study} />
                    {PROTEIN_PHASES.map((phase, index) => (
                        <View key={phase} style={[shared.cardRow, shared.cardRowInline, index > 0 ? shared.cardRowDivider : null]}>
                            <View style={styles.proteinLabel}>
                                <Text style={[shared.cardRowTitle, shared.cardRowText]}>{t(phase)}</Text>
                                <Text style={styles.recommended} testID={`protein-recommended-${phase}`}>
                                    {t('recommended', {
                                        min: perKg(RECOMMENDED_PROTEIN_PER_KG[phase].min),
                                        max: perKg(RECOMMENDED_PROTEIN_PER_KG[phase].max),
                                    })}
                                </Text>
                            </View>
                            <Stepper
                                value={perKg(settings.proteinPerKg[phase])}
                                unit={t('gramsPerKg')}
                                onDecrease={() => settings.stepProtein(phase, -1)}
                                onIncrease={() => settings.stepProtein(phase, 1)}
                                decreaseLabel={t('proteinLess', { phase: t(phase) })}
                                increaseLabel={t('proteinMore', { phase: t(phase) })}
                                testID={`protein-${phase}`}
                            />
                        </View>
                    ))}
                </Card>
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    profile: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    avatar: {
        width: AVATAR,
        height: AVATAR,
        borderRadius: AVATAR / 2,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    who: {
        flex: 1,
        minWidth: 0,
    },
    name: {
        ...TEXT.cardTitle,
        color: colors.text,
    },
    facts: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    phases: {
        gap: 12,
    },
    note: {
        ...TEXT.secondary,
        color: colors.textSecondary,
        paddingHorizontal: 4,
    },
    rangeHint: {
        paddingTop: 14,
    },
    study: {
        marginTop: 14,
    },
    proteinLabel: {
        flex: 1,
        gap: 2,
    },
    recommended: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
});

export default GoalSettings;
