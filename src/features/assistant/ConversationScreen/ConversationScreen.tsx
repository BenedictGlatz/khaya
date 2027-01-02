/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useRef } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { clearAiConversation } from '@core/storage';
import type { AiTurn } from '@core/storage';
import { confirmAlert } from '@core/utils/confirmAlert';
import { useAssistantContext } from '@features/assistant/AssistantProvider';
import { isBusy as isBusyIn, needsSettings } from '@features/assistant/assistantTypes';
import { beginsAnew, conversationNow } from '@features/assistant/conversationNow';
import MessageField from '@features/assistant/MessageField';
import PastTurn from '@features/assistant/PastTurn';
import SaidWords from '@features/assistant/SaidWords';
import SpeakingChameleon from '@features/assistant/SpeakingChameleon';
import { useVisibleArea } from '@features/assistant/useVisibleArea';
import { useTranslations } from '@i18n/useTranslations';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import type { RootScreenProps } from '@navigation/types';
import BackButton from '@shared/BackButton';
import BottomBarSpace from '@shared/BottomBarSpace';
import IconButton from '@shared/IconButton';
import { TrashIcon } from '@shared/icons';
import ScreenHeader from '@shared/ScreenHeader';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET, PAGE_PADDING } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import strings from './ConversationScreen.i18n';
import EdgeFade from './EdgeFade';
import { useMoment } from './useMoment';
import { useStayAtEnd } from './useStayAtEnd';

const EXAMPLES = ['exampleLog', 'exampleAsk', 'exampleSleep'] as const;
// Between the field and the keyboard, which covers the bar.
const ABOVE_KEYBOARD = 8;

/**
 * The page with the conversation (#614, ADR 0095), opened by holding the chameleon on the bar: what was said on this
 * device, what was changed, and the field to go on. It shows the same state as the bubble on the bar.
 * @param props - Screen props from the navigator
 * @returns The page
 */
const ConversationScreen = ({ navigation }: RootScreenProps<'Conversation'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const assistant = useAssistantContext();
    const { view, missing, turns, photos, undoableTurn, draft } = assistant;
    const { past, turn, saying } = conversationNow(turns, view, missing);
    const momentOf = useMoment();
    const field = useRef<TextInput>(null);
    const area = useVisibleArea();
    const list = useStayAtEnd(`${saying.kind} ${turn?.id ?? ''}`);
    const isBusy = isBusyIn(view);
    const isAsking = view.kind === 'asking';

    const handleDelete = (): void => confirmAlert(t('deleteTitle'), t('deleteMessage'), () => { void clearAiConversation(); }, undefined, { icon: 'trash' });
    const handleSetUp = (): void => navigation.navigate('Settings', { page: 'ai' }, { pop: true });
    // As on the bar: a tap listens, or cancels while it is busy. A question wants one of its buttons.
    const handleChameleon = (): void => {
        if (isBusy) assistant.close();
        else if (!isAsking) assistant.speak();
    };
    const handleExample = (example: string): void => {
        assistant.write(example);
        field.current?.focus();
    };
    const undoFor = (id: string | undefined): (() => void) | undefined => (id !== undefined && id === undoableTurn && !isBusy && !isAsking ? assistant.undo : undefined);
    const moment = (one: AiTurn, before: AiTurn | undefined): ReactElement | null =>
        (beginsAnew(one, before) ? <Text style={styles.moment}>{momentOf(one.at)}</Text> : null);

    return (
        <SafeAreaView edges={TAB_SCREEN_EDGES} testID="screen-conversation" style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
            <View style={[styles.header, area.keyboard > 0 || area.top > 0 ? { paddingTop: area.top + ABOVE_KEYBOARD } : null]}>
                <ScreenHeader title={t('title')} leading={<BackButton onPress={() => navigation.goBack()} testID="conversation-back" />}>
                    {turns.length > 0 ? (
                        <IconButton onPress={handleDelete} disabled={isBusy || isAsking} accessibilityLabel={t('delete')} testID="conversation-delete">
                            <TrashIcon color={colors.textSecondary} size={22} />
                        </IconButton>
                    ) : null}
                </ScreenHeader>
            </View>
            <View style={styles.listPlace}>
                <ScrollView
                    {...list} scrollEventThrottle={16} contentContainerStyle={[styles.content, turns.length === 0 ? styles.nothingYet : null]} showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled" testID="conversation-list"
                >
                    {past.map((one, index) => (
                        <React.Fragment key={one.id}>
                            {moment(one, past[index - 1])}
                            <PastTurn turn={one} photo={photos[one.id]} onUndo={undoFor(one.id)} />
                        </React.Fragment>
                    ))}
                    {turn ? moment(turn, past.at(-1)) : null}
                    <SpeakingChameleon
                        saying={saying}
                        passedLimit={view.kind === 'answer' ? view.passedLimit : null}
                        onPress={handleChameleon}
                        onDecide={assistant.decide}
                        onUndo={undoFor(turn?.id)}
                        onSetUp={missing || (view.kind === 'trouble' && needsSettings(view.trouble)) ? handleSetUp : undefined}
                    >
                        {turn ? <SaidWords turn={turn} photo={photos[turn.id]} style={styles.beside} /> : null}
                    </SpeakingChameleon>
                    {saying.kind === 'greeting' ? (
                        <View style={styles.examples}>
                            {EXAMPLES.map(key => (
                                <TouchableOpacity key={key} style={styles.example} onPress={() => handleExample(t(key))} accessibilityRole="button" testID={`conversation-${key}`}>
                                    <Text style={styles.exampleText}>{t(key)}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    ) : null}
                </ScrollView>
                <EdgeFade edge="top" />
                <EdgeFade edge="bottom" />
            </View>
            {missing ? null : (
                <MessageField
                    draft={draft} onWrite={assistant.write}
                    photo={view.kind === 'typing' ? view.photo : undefined} onDropPhoto={assistant.dropPhoto} onTakePhoto={assistant.takePhoto}
                    onSend={() => assistant.send(draft)} onSpeak={assistant.speak} onStop={assistant.close}
                    isBusy={isBusy || isAsking} inputRef={field}
                />
            )}
            {area.keyboard > 0 ? <View style={{ height: area.keyboard + ABOVE_KEYBOARD }} /> : <BottomBarSpace fade={false} />}
        </SafeAreaView>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    // The title stands where it does on the other pages, and nothing scrolls under it.
    header: { paddingHorizontal: PAGE_PADDING, paddingTop: TOP_FADE_HEIGHT + 16 },
    listPlace: { flex: 1 },
    // A short conversation stands at the end, near the field and the thumb.
    content: { flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: PAGE_PADDING, paddingVertical: TOP_FADE_HEIGHT, gap: 18 },
    nothingYet: { justifyContent: 'center' },
    moment: { ...TEXT.label, color: colors.textMuted, textAlign: 'center', marginTop: 6 },
    beside: { maxWidth: '100%' },
    examples: { alignItems: 'flex-end', gap: 8 },
    // They look like something the user said, as a tap makes them.
    example: { minHeight: MIN_TOUCH_TARGET, justifyContent: 'center', backgroundColor: colors.primarySoft, borderRadius: MIN_TOUCH_TARGET / 2, paddingHorizontal: 16, paddingVertical: 10 },
    exampleText: { fontFamily: FONT_FAMILY.body700, fontSize: 16, lineHeight: 21, color: colors.text },
});

export default ConversationScreen;
