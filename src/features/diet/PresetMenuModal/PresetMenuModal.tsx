/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { WeekPreset, WeekPresetDays } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import { CloseIcon } from '@shared/icons';
import type { PlannerDay } from '@features/diet/plannerWeek';
import PresetMenuHome from '@features/diet/PresetMenuHome';
import SavePresetPage from '@features/diet/SavePresetPage';
import LoadPresetPage from '@features/diet/LoadPresetPage';
import CreatePresetPage from '@features/diet/CreatePresetPage';
import PresetConfirmOverlay from '@features/diet/PresetConfirmOverlay';
import type { PresetDialog } from '@features/diet/PresetConfirmOverlay/PresetConfirmOverlay';
import { usePresetMenu } from './usePresetMenu';
import strings from './PresetMenuModal.i18n';
import Dialog from '@shared/Dialog';
import IconButton from '@shared/IconButton';

/** The dialog's pages. */
type PresetPage = 'menu' | 'save' | 'load' | 'create';

/** Props of {@link PresetMenuModal}. */
export interface PresetMenuModalProps {
    visible: boolean;
    /** The week the planner shows: what "save this week" saves and a preset loads into. */
    week: PlannerDay[];
    onClose: () => void;
    /** Called after a preset has been loaded into the week, so the planner re-reads it. */
    onPresetLoaded: () => void;
}

/**
 * The week-preset dialog: save the displayed week, load a preset into it,
 * delete one, or build one from scratch.
 * @param props - Component props, see {@link PresetMenuModalProps}
 * @returns The rendered modal
 */
const PresetMenuModal = ({ visible, week, onClose, onPresetLoaded }: PresetMenuModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const menu = usePresetMenu(week.map(day => day.date));
    const { refresh } = menu;

    const [page, setPage] = useState<PresetPage>('menu');
    const [dialog, setDialog] = useState<PresetDialog | null>(null);

    // Every opening starts on the menu, with no message left over from last time.
    // Adjusted while rendering rather than in an effect; see AddIngredientModal.
    const [wasVisible, setWasVisible] = useState(visible);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) {
            setPage('menu');
            setDialog(null);
        }
    }

    // Presets and dishes may have changed elsewhere since the last opening.
    useEffect(() => {
        if (visible) void refresh();
        // `refresh` is a new function each render; only an opening should re-read.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible]);

    const showMessage = (title: string, message: string): void => setDialog({ title, message });

    const handleSaveWeek = async (name: string): Promise<void> => {
        const result = await menu.saveWeek(name);
        if (result === 'empty') {
            showMessage(t('emptyWeekTitle'), t('emptyWeekMessage'));
        } else if (result === 'saved') {
            setPage('menu');
            showMessage(t('savedTitle'), t('savedMessage', { name }));
        }
    };

    const handleSaveDraft = async (name: string, days: WeekPresetDays): Promise<void> => {
        if (Object.keys(days).length === 0) {
            showMessage(t('emptyPresetTitle'), t('emptyPresetMessage'));
            return;
        }
        if (await menu.saveDays(name, days)) {
            setPage('menu');
            showMessage(t('savedTitle'), t('createdMessage', { name }));
        }
    };

    const handleLoad = (preset: WeekPreset): void => {
        setDialog({
            title: t('loadPresetTitle'),
            message: t('loadPresetMessage', { name: preset.name }),
            onConfirm: () => {
                setDialog(null);
                void menu.applyPreset(preset).then(loaded => {
                    if (!loaded) return;
                    onPresetLoaded();
                    onClose();
                });
            },
        });
    };

    const handleDelete = (preset: WeekPreset): void => {
        setDialog({
            title: t('deletePresetTitle'),
            message: t('deletePresetMessage', { name: preset.name }),
            isDestructive: true,
            onConfirm: () => {
                setDialog(null);
                void menu.deletePreset(preset);
            },
        });
    };

    const backToMenu = (): void => setPage('menu');

    return (
        <Dialog visible={visible} onClose={onClose} style={styles.container}>
            <View style={styles.closeButton}>
                <IconButton onPress={onClose} accessibilityLabel={t('common:close')}>
                    <CloseIcon color={colors.text} size={20} />
                </IconButton>
            </View>

            {page === 'menu' && (
                <PresetMenuHome
                    presetCount={menu.presets.length}
                    onSaveWeek={() => setPage('save')}
                    onLoad={() => setPage('load')}
                    onCreate={() => setPage('create')}
                />
            )}
            {page === 'save' && <SavePresetPage isBusy={menu.isBusy} onBack={backToMenu} onSave={name => void handleSaveWeek(name)} />}
            {page === 'load' && <LoadPresetPage presets={menu.presets} onBack={backToMenu} onLoad={handleLoad} onDelete={handleDelete} />}
            {page === 'create' && (
                <CreatePresetPage
                    week={week}
                    dishes={menu.dishes}
                    isBusy={menu.isBusy}
                    onBack={backToMenu}
                    onSave={(name, days) => void handleSaveDraft(name, days)}
                />
            )}

            {dialog && <PresetConfirmOverlay dialog={dialog} onDismiss={() => setDialog(null)} />}
        </Dialog>
    );
};

// Room above the pages for the close button in the corner.
const CLOSE_BUTTON_ROOM = 60;

const createStyles = (_colors: ThemeColors) => StyleSheet.create({
    container: {
        maxWidth: 420,
        paddingTop: CLOSE_BUTTON_ROOM,
    },
    closeButton: {
        position: 'absolute',
        top: 12,
        right: 12,
        zIndex: 10,
    },
});

export default PresetMenuModal;
