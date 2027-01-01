/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { modelsFor } from '@core/ai';
import type { AiModel, AiModelUse } from '@core/ai';
import i18n from '@i18n/i18n';
import { useTranslations } from '@i18n/useTranslations';
import BottomSheet from '@shared/BottomSheet';
import SettingHint from '@shared/SettingHint';
import SheetHeader from '@shared/SheetHeader';
import { CheckIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { PAGE_PADDING } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import strings from './AiModelSheet.i18n';

/** Props of {@link AiModelSheet}. */
export interface AiModelSheetProps {
    visible: boolean;
    use: AiModelUse;
    /** The provider's models, or null while they load. */
    models: readonly AiModel[] | null;
    /** Why they could not be loaded, already translated. */
    problem: string | null;
    /** The id chosen, or null: none yet for the chat, the chat's own for the pictures. */
    selected: string | null;
    onSelect: (id: string | null) => void;
    onClose: () => void;
}

const ROW_MIN_HEIGHT = 60;
const BOTTOM_ROOM = 40;

/**
 * Chooses a model of the provider (#559): for the chat only those that read photos and call tools, each with what it costs.
 * @param props - Component props, see {@link AiModelSheetProps}
 * @returns The sheet
 */
const AiModelSheet = ({ visible, use, models, problem, selected, onSelect, onClose }: AiModelSheetProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const offered = modelsFor(models ?? [], use);
    const dollars = new Intl.NumberFormat(i18n.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const renderRow = (id: string | null, name: string, price: AiModel['price'], index: number): ReactElement => (
        <TouchableOpacity
            key={id ?? 'chat'}
            style={[styles.row, index > 0 ? styles.divided : null]}
            onPress={() => { onSelect(id); onClose(); }}
            accessibilityRole="radio"
            accessibilityState={{ checked: id === selected }}
            testID={`ai-model-${id ?? 'chat'}`}
        >
            <View style={styles.text}>
                <Text style={styles.name}>{name}</Text>
                {price ? <Text style={styles.price}>{t('price', { input: dollars.format(price.input), output: dollars.format(price.output) })}</Text> : null}
            </View>
            {id === selected ? <CheckIcon color={colors.primaryText} size={22} /> : null}
        </TouchableOpacity>
    );

    return (
        <BottomSheet visible={visible} onClose={onClose} isTall testID="ai-model-sheet">
            <SheetHeader title={t(use)} onClose={onClose} closeTestID="ai-model-close" />
            <ScrollView contentContainerStyle={styles.content}>
                {models === null && !problem ? <ActivityIndicator color={colors.primaryText} style={styles.wait} /> : null}
                {problem ? <Text style={styles.problem}>{problem}</Text> : null}
                {offered.some(({ price }) => price) ? <SettingHint style={styles.price}>{t('priceHint')}</SettingHint> : null}
                <View>
                    {use === 'images' && models ? renderRow(null, t('likeChat'), null, 0) : null}
                    {offered.map((model, index) => renderRow(model.id, model.name, model.price, use === 'images' ? index + 1 : index))}
                </View>
                {models && offered.length === 0 ? <Text style={styles.price}>{t('none')}</Text> : null}
            </ScrollView>
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    content: {
        paddingHorizontal: PAGE_PADDING,
        paddingBottom: BOTTOM_ROOM,
        gap: 10,
    },
    wait: {
        marginTop: BOTTOM_ROOM,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: ROW_MIN_HEIGHT,
        paddingVertical: 10,
    },
    divided: {
        borderTopWidth: 1.5,
        borderTopColor: colors.line,
    },
    text: {
        flex: 1,
    },
    name: {
        ...TEXT.listItem,
        color: colors.text,
    },
    price: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    problem: {
        ...TEXT.secondary,
        color: colors.errorText,
    },
});

export default AiModelSheet;
