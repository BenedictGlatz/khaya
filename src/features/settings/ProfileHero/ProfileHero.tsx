/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import { CARD_PADDING, CARD_RADIUS, MIN_TOUCH_TARGET, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import type { GoalPhase } from '@core/calculations';
import { ChevronRightIcon } from '@shared/icons';
import ProfileChameleon from './ProfileChameleon';
import strings from './ProfileHero.i18n';

// Sizes from the design: the dark round frame, and the chameleon in it, 66 % of its width.
const AVATAR = 84;
const FIGURE_WIDTH = 55;
// The soft circle in the top corner, and the wash of the stat tiles, on the accent.
const GLOW_SIZE = 200;
const GLOW = 'rgba(255, 255, 255, 0.18)';
const TILE_WASH = 'rgba(0, 0, 0, 0.08)';

/** Props of {@link ProfileHero}. */
export interface ProfileHeroProps {
    name: string;
    phase: GoalPhase;
    /** Today's day of the phase and its length; left out outside a running phase. */
    phaseDay: { day: number; total: number } | null;
    calories: number;
    /** The latest weight in kg, if any was entered. */
    weight: number | null;
    protein: number;
    onEdit: () => void;
}

/**
 * The top of the settings (#243), on the accent: the chameleon's face, the
 * user's name and phase, their daily calories, weight and protein, and the
 * way to their profile and goals.
 * @param props - Component props, see {@link ProfileHeroProps}
 * @returns The card
 */
const ProfileHero = ({ name, phase, phaseDay, calories, weight, protein, onEdit }: ProfileHeroProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const phaseText = phaseDay ? t('phaseDay', { phase: t(phase), day: phaseDay.day, total: phaseDay.total }) : t(phase);
    const stats = [
        { key: 'calories', value: Math.round(calories).toLocaleString(language), label: t('caloriesPerDay') },
        {
            key: 'weight',
            value: weight === null ? t('noWeight') : `${weight.toLocaleString(language, { maximumFractionDigits: 1 })} ${t('common:kg')}`,
            label: t('weight'),
        },
        { key: 'protein', value: t('grams', { grams: Math.round(protein) }), label: t('protein') },
    ];

    return (
        <View style={styles.card} testID="settings-profile">
            <View style={styles.glow} />
            <View style={styles.top}>
                <View style={styles.avatar}><ProfileChameleon size={AVATAR} width={FIGURE_WIDTH} color={colors.primary} /></View>
                <View style={styles.who}>
                    <Text style={styles.name} numberOfLines={1}>{name}</Text>
                    <View style={styles.phase}><Text style={styles.phaseText}>{phaseText}</Text></View>
                </View>
            </View>
            <View style={styles.stats}>
                {stats.map(stat => (
                    <View key={stat.key} style={styles.stat} testID={`settings-profile-${stat.key}`}>
                        <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>{stat.value}</Text>
                        <Text style={styles.statLabel} numberOfLines={1}>{stat.label}</Text>
                    </View>
                ))}
            </View>
            <TouchableOpacity style={styles.edit} onPress={onEdit} accessibilityRole="button" testID="settings-open-goals">
                <Text style={styles.editText}>{t('edit')}</Text>
                <ChevronRightIcon color={colors.primary} size={18} />
            </TouchableOpacity>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        borderRadius: CARD_RADIUS + 4,
        backgroundColor: colors.primary,
        padding: CARD_PADDING + 4,
        gap: 16,
        overflow: 'hidden',
    },
    glow: {
        position: 'absolute',
        top: -GLOW_SIZE / 3,
        right: -GLOW_SIZE / 4,
        width: GLOW_SIZE,
        height: GLOW_SIZE,
        borderRadius: GLOW_SIZE / 2,
        backgroundColor: GLOW,
    },
    top: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    avatar: {
        width: AVATAR,
        height: AVATAR,
        borderRadius: AVATAR / 2,
        backgroundColor: colors.onPrimary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    who: { flex: 1, minWidth: 0, gap: 6, alignItems: 'flex-start' },
    name: { fontFamily: FONT_FAMILY.display700, fontSize: 28, color: colors.onPrimary },
    phase: {
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.onPrimary,
        borderRadius: 16,
        paddingHorizontal: 12,
        paddingVertical: 3,
    },
    phaseText: { fontFamily: FONT_FAMILY.body800, fontSize: 14, color: colors.onPrimary },
    stats: { flexDirection: 'row', gap: 10 },
    stat: { flex: 1, borderRadius: 18, backgroundColor: TILE_WASH, paddingHorizontal: 12, paddingVertical: 10 },
    statValue: { fontFamily: FONT_FAMILY.display700, fontSize: 20, color: colors.onPrimary },
    statLabel: { fontFamily: FONT_FAMILY.body700, fontSize: 13, color: colors.onPrimary, opacity: 0.85 },
    edit: {
        minHeight: MIN_TOUCH_TARGET + 12,
        borderRadius: (MIN_TOUCH_TARGET + 12) / 2,
        backgroundColor: colors.onPrimary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    editText: { fontFamily: FONT_FAMILY.body800, fontSize: 17, color: colors.primary },
});

export default ProfileHero;
