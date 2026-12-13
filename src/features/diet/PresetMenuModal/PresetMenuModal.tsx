/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { Modal, View, StyleSheet, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { WeekPreset, WeekPresetDays } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import { CloseIcon } from '@features/diet/DietIcons';
import type { PlannerDay } from '@features/diet/plannerWeek';
import PresetMenuHome from '@features/diet/PresetMenuHome';
import SavePresetPage from '@features/diet/SavePresetPage';
import LoadPresetPage from '@features/diet/LoadPresetPage';
import CreatePresetPage from '@features/diet/CreatePresetPage';
import PresetConfirmOverlay from '@features/diet/PresetConfirmOverlay';
import type { PresetDialog } from '@features/diet/PresetConfirmOverlay/PresetConfirmOverlay';
import { usePresetMenu } from './usePresetMenu';
import strings from './PresetMenuModal.i18n';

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
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.backdrop}>
                    {/* Swallows taps on the dialog itself, so only the backdrop closes it. */}
                    <TouchableWithoutFeedback onPress={() => undefined}>
                        <View style={styles.container}>
                            <TouchableOpacity
                                style={styles.closeButton}
                                onPress={onClose}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                accessibilityRole="button"
                                accessibilityLabel={t('common:close')}
                            >
                                <CloseIcon color={colors.textMuted} />
                            </TouchableOpacity>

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
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    backdrop: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
        backgroundColor: colors.overlay,
    },
    container: {
        width: '100%',
        maxWidth: 420,
        borderRadius: 20,
        padding: 20,
        paddingTop: 44,
        elevation: 10,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        backgroundColor: colors.background,
    },
    closeButton: {
        position: 'absolute',
        top: 14,
        right: 14,
        zIndex: 10,
        padding: 4,
    },
});

export default PresetMenuModal;
