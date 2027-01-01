/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { TRACKING_CHOICE_CARDS, homeCardGroup, homeCardSize, neighbourOnStart } from '@core/utils/homeCards';
import type { HomeCardKey, HomeCards } from '@core/utils/homeCards';
import CaffeineCardSettings from '@features/settings/CaffeineCardSettings';
import groupStrings from '@features/settings/HomeCardGroup/HomeCardGroup.i18n';
import cardStrings from '@features/settings/HomeCardsSettings/HomeCardsSettings.i18n';
import SaunaCardSettings from '@features/settings/SaunaCardSettings';
import StepsCardSettings from '@features/settings/StepsCardSettings';
import SunscreenCardSettings from '@features/settings/SunscreenCardSettings';
import WaterCardSettings from '@features/settings/WaterCardSettings';
import { useTranslations } from '@i18n/useTranslations';
import BedtimeField from '@shared/BedtimeField';
import BottomSheet from '@shared/BottomSheet';
import Button from '@shared/Button';
import IconButton from '@shared/IconButton';
import SettingHint from '@shared/SettingHint';
import SheetHeader from '@shared/SheetHeader';
import StudyNote from '@shared/StudyNote';
import { ChevronDownIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { PAGE_PADDING } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import strings from './HomeCardSheet.i18n';

const ARROW_SIZE = 20;

/** Props of {@link HomeCardSheet}. */
export interface HomeCardSheetProps {
    visible: boolean;
    card: HomeCardKey;
    cards: HomeCards;
    /** Puts the card into the other group. */
    onSwitchGroup: () => void;
    /** Moves it past its neighbour on Start: -1 up, 1 down. */
    onMove: (step: -1 | 1) => void;
    onClose: () => void;
}

/**
 * What a card of Start can do, opened by a tap on its name in the settings (#565): go to the other group without being
 * dragged, move on Start past a card of the other group, and its own settings.
 * @param props - Component props, see {@link HomeCardSheetProps}
 * @returns The sheet
 */
const HomeCardSheet = ({ visible, card, cards, onSwitchGroup, onMove, onClose }: HomeCardSheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { t: tCard } = useTranslations(cardStrings);
    const { t: tGroup } = useTranslations(groupStrings);
    const isActive = homeCardGroup(cards, card) === 'active';
    const before = neighbourOnStart(cards, card, -1);
    const after = neighbourOnStart(cards, card, 1);
    const place = before ? t('after', { card: tCard(before) }) : t('first');

    return (
        <BottomSheet visible={visible} onClose={onClose} testID="home-card-sheet">
            <SheetHeader title={tCard(card)} subtitle={tCard(`${card}Hint`)} onClose={onClose} closeTestID="home-card-sheet-close" />
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
                {TRACKING_CHOICE_CARDS.includes(card) ? (
                    <Button
                        title={tGroup(isActive ? 'makePassive' : 'makeActive')}
                        onPress={onSwitchGroup}
                        variant="secondary"
                        compact
                        testID="home-card-switch-group"
                    />
                ) : null}
                {homeCardSize(cards, card) === 'off' ? null : (
                    <View style={styles.row}>
                        <View style={styles.texts}>
                            <Text style={styles.label}>{t('place')}</Text>
                            <Text style={styles.hint} testID="home-card-place">{place}</Text>
                        </View>
                        <IconButton onPress={() => onMove(-1)} disabled={!before} accessibilityLabel={tGroup('moveUp')} testID="home-card-up">
                            <View style={styles.up}><ChevronDownIcon color={colors.text} size={ARROW_SIZE} /></View>
                        </IconButton>
                        <IconButton onPress={() => onMove(1)} disabled={!after} accessibilityLabel={tGroup('moveDown')} testID="home-card-down">
                            <ChevronDownIcon color={colors.text} size={ARROW_SIZE} />
                        </IconButton>
                    </View>
                )}
                {card === 'water' ? <WaterCardSettings /> : null}
                {card === 'sauna' ? <SaunaCardSettings isPassive={!isActive} /> : null}
                {card === 'caffeine' ? <CaffeineCardSettings /> : null}
                {card === 'steps' ? <StepsCardSettings /> : null}
                {card === 'sleep' ? <BedtimeField /> : null}
                {card === 'sunscreen' ? <SunscreenCardSettings /> : null}
                {card === 'heart' ? (
                    <>
                        <SettingHint style={styles.hint}>{t('heartNote')}</SettingHint>
                        <StudyNote topic="heart" />
                    </>
                ) : null}
                {card === 'alcohol' ? <StudyNote topic="alcohol" /> : null}
                {card === 'smoking' ? <StudyNote topic="smoking" /> : null}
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
        gap: 18,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    texts: {
        flex: 1,
    },
    label: {
        ...TEXT.listItem,
        color: colors.text,
    },
    hint: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    up: {
        transform: [{ rotate: '180deg' }],
    },
});

export default HomeCardSheet;
