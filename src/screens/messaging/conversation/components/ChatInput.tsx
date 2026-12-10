import { useTranslation } from 'react-i18next';
import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { CameraLightIcon, CrossIcon, PlayIcon } from '~/assets/svgs';
import { BaseText, BaseTextInput, FastImage } from '~/components/rn-components';
import { IMessage } from '~/interfaces';
import { PickedMedia, pickMedia, getMessagePreviewText } from '~/utils';
import { Typography } from '~/constants';
import { useTheme, Theme } from '~/hooks';

// One line = INPUT_LINE_HEIGHT + 2 * INPUT_PADDING_V, which matches the 32px
// camera button, so placeholder / single-line text sits vertically centered.
const INPUT_LINE_HEIGHT = 20;
const INPUT_PADDING_V = 6;
const MIN_INPUT_HEIGHT = INPUT_LINE_HEIGHT + INPUT_PADDING_V * 2;
const MAX_INPUT_HEIGHT = 100;
const TYPING_IDLE_MS = 2000;
/**
 * While typing continues, re-send `true` this often so the receiver's expiry
 * (TYPING_EXPIRE_MS in useConversationLogic) never fires mid-typing.
 * Max gap between `true`s is keepalive + idle (< 4s), under the 5s expiry.
 */
const TYPING_KEEPALIVE_MS = 2000;

export interface ChatInputProps {
  inputRef: React.RefObject<TextInput | null>;
  editingMessage: IMessage | null;
  /** Message being replied to, shown as a bar above the input. */
  replyingTo: IMessage | null;
  /** Display name of the replied-to sender ("chính mình" for own messages). */
  replyingToName?: string;
  selectedMedia: PickedMedia | null;
  isUploading: boolean;
  onCancelEdit: () => void;
  onCancelReply: () => void;
  onSelectMedia: (media: PickedMedia | null) => void;
  /** Resolves true when the text was consumed (input should be cleared). */
  onSend: (text: string) => Promise<boolean> | boolean;
  /**
   * Called when the local typing state flips, plus a periodic `true`
   * keepalive while the user keeps typing.
   */
  onTypingChange: (isTyping: boolean) => void;
}

/**
 * Owns the draft text so keystrokes only re-render this component instead of
 * the whole conversation screen (header + message list).
 */
const ChatInput = ({
  inputRef,
  editingMessage,
  replyingTo,
  replyingToName,
  selectedMedia,
  isUploading,
  onCancelEdit,
  onCancelReply,
  onSelectMedia,
  onSend,
  onTypingChange,
}: ChatInputProps) => {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const styles = useMemo(() => getStyles(theme), [theme]);

  const [text, setText] = useState('');
  const [isTexting, setIsTexting] = useState(false);

  const isTypingRef = useRef(false);
  const lastTypingSentAtRef = useRef(0);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onTypingChangeRef = useRef(onTypingChange);
  onTypingChangeRef.current = onTypingChange;

  const setTyping = useCallback((next: boolean) => {
    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    if (next) {
      idleTimerRef.current = setTimeout(() => {
        idleTimerRef.current = null;
        if (isTypingRef.current) {
          isTypingRef.current = false;
          onTypingChangeRef.current(false);
        }
      }, TYPING_IDLE_MS);
    }
    if (isTypingRef.current !== next) {
      isTypingRef.current = next;
      if (next) lastTypingSentAtRef.current = Date.now();
      onTypingChangeRef.current(next);
    } else if (
      next &&
      Date.now() - lastTypingSentAtRef.current >= TYPING_KEEPALIVE_MS
    ) {
      lastTypingSentAtRef.current = Date.now();
      onTypingChangeRef.current(true);
    }
  }, []);

  // Stop typing indicator on unmount.
  useEffect(() => {
    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      if (isTypingRef.current) {
        isTypingRef.current = false;
        onTypingChangeRef.current(false);
      }
    };
  }, []);

  // Pre-fill when entering edit mode; clear when leaving it.
  const editingId = editingMessage?.id;
  const editingContent = editingMessage?.content;
  const wasEditingRef = useRef(false);
  useEffect(() => {
    if (editingId) {
      wasEditingRef.current = true;
      setText(editingContent || '');
      setIsTexting(true);
      const timer = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    }
    if (wasEditingRef.current) {
      wasEditingRef.current = false;
      setText('');
      setIsTexting(false);
    }
    return undefined;
  }, [editingId, editingContent, inputRef]);

  // Focus the input when a reply starts (keeps whatever was already typed).
  const replyingToId = replyingTo?.id;
  useEffect(() => {
    if (!replyingToId) return undefined;
    const timer = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(timer);
  }, [replyingToId, inputRef]);

  const handleChangeText = useCallback(
    (value: string) => {
      setText(value);
      setTyping(value.length > 0);
    },
    [setTyping],
  );

  const textRef = useRef(text);
  textRef.current = text;
  const handleSubmit = useCallback(async () => {
    const sent = await onSend(textRef.current);
    if (sent) {
      inputRef.current?.clear();
      setText('');
      setIsTexting(false);
      setTyping(false);
    }
  }, [onSend, inputRef, setTyping]);

  const handlePickMedia = useCallback(async () => {
    const media = await pickMedia('all');
    if (media) onSelectMedia(media);
  }, [onSelectMedia]);

  const handleRemoveMedia = useCallback(
    () => onSelectMedia(null),
    [onSelectMedia],
  );
  const handleFocus = useCallback(() => setIsTexting(true), []);
  const handleBlur = useCallback(() => setIsTexting(false), []);

  const hasText = text.trim().length > 0;

  const mediaSource = useMemo(
    () => (selectedMedia ? { uri: selectedMedia.uri } : undefined),
    [selectedMedia],
  );

  return (
    <View style={styles.inputContainer}>
      <View style={styles.unifiedInputWrapper}>
        {editingMessage ? (
          <View style={styles.editBarContainer}>
            <View style={styles.editBarAccentLine} />
            <View style={styles.editBarContent}>
              <BaseText
                typography={Typography.bodyBold.small}
                color={theme.primaryBlue}
              >
                {t('messaging.chatInput.editingTitle')}
              </BaseText>
              <BaseText
                typography={Typography.bodyRegular.small}
                color={theme.subtext}
                numberOfLines={1}
              >
                {editingMessage.content}
              </BaseText>
            </View>
            <TouchableOpacity
              style={styles.cancelEditButton}
              onPress={onCancelEdit}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <CrossIcon width={10} height={10} color={theme.subtext} />
            </TouchableOpacity>
          </View>
        ) : null}
        {replyingTo && !editingMessage ? (
          <View style={styles.editBarContainer}>
            <View style={styles.editBarAccentLine} />
            <View style={styles.editBarContent}>
              <BaseText
                typography={Typography.bodyBold.small}
                color={theme.primaryBlue}
                numberOfLines={1}
              >
                {t('messaging.chatInput.replyingTo', {
                  name: replyingToName || '',
                }).trim()}
              </BaseText>
              <BaseText
                typography={Typography.bodyRegular.small}
                color={theme.subtext}
                numberOfLines={1}
              >
                {getMessagePreviewText(replyingTo)}
              </BaseText>
            </View>
            <TouchableOpacity
              style={styles.cancelEditButton}
              onPress={onCancelReply}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <CrossIcon width={10} height={10} color={theme.subtext} />
            </TouchableOpacity>
          </View>
        ) : null}
        {selectedMedia ? (
          <View style={styles.mediaPreviewContainer}>
            <View style={styles.mediaPreviewWrapper}>
              <FastImage
                source={mediaSource}
                style={styles.mediaPreviewThumb}
                resizeMode="cover"
              />
              {selectedMedia.type === 'video' ? (
                <View style={styles.videoBadgeSmall}>
                  <PlayIcon width={10} height={10} color={theme.white} />
                </View>
              ) : null}
              <TouchableOpacity
                style={styles.removeMediaButton}
                onPress={handleRemoveMedia}
                disabled={isUploading}
              >
                <CrossIcon width={12} height={12} color={theme.white} />
              </TouchableOpacity>
              {isUploading ? (
                <View style={styles.uploadingOverlay}>
                  <ActivityIndicator size="small" color={theme.white} />
                </View>
              ) : null}
            </View>
          </View>
        ) : null}
        <View style={styles.messageInputRow}>
          {(!isTexting || !hasText) && !editingMessage ? (
            <TouchableOpacity
              style={styles.cameraIcon}
              onPress={handlePickMedia}
              disabled={isUploading}
            >
              <CameraLightIcon height={20} width={20} />
            </TouchableOpacity>
          ) : null}
          <View style={styles.textInputWrapper}>
            <BaseTextInput
              style={styles.textInput}
              ref={inputRef}
              placeholder={
                editingMessage
                  ? t('messaging.chatInput.editPlaceholder')
                  : t('messaging.chatInput.placeholder')
              }
              value={text}
              onChangeText={handleChangeText}
              onFocus={handleFocus}
              onBlur={handleBlur}
              onSubmitEditing={handleSubmit}
              multiline={true}
            />
          </View>
          {hasText || selectedMedia || editingMessage ? (
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={isUploading}
              style={styles.sendButton}
            >
              {isUploading ? (
                <ActivityIndicator size="small" color={theme.primaryBlue} />
              ) : (
                <BaseText
                  typography={Typography.bodyBold.medium}
                  color={theme.primaryBlue}
                >
                  {t('messaging.chatInput.send')}
                </BaseText>
              )}
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  );
};

export default memo(ChatInput);

const getStyles = (theme: Theme) =>
  StyleSheet.create({
    inputContainer: {
      paddingHorizontal: 16,
      paddingBottom: 8,
    },
    unifiedInputWrapper: {
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 22,
      backgroundColor: theme.input,
      overflow: 'hidden',
    },
    messageInputRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      paddingHorizontal: 12,
      paddingVertical: 8,
      minHeight: 44,
      gap: 8,
    },
    cameraIcon: {
      backgroundColor: theme.bubbleLavender,
      borderRadius: 16,
      width: 32,
      height: 32,
      justifyContent: 'center',
      alignItems: 'center',
      alignSelf: 'flex-end',
      marginBottom: 0,
    },
    textInputWrapper: {
      flex: 1,
      justifyContent: 'center',
    },
    // Multiline inputs grow with their content between min and max height,
    // so no manual onContentSizeChange measuring is needed.
    textInput: {
      fontSize: 15,
      lineHeight: INPUT_LINE_HEIGHT,
      paddingTop: INPUT_PADDING_V,
      paddingBottom: INPUT_PADDING_V,
      paddingHorizontal: 4,
      minHeight: MIN_INPUT_HEIGHT,
      maxHeight: MAX_INPUT_HEIGHT,
      textAlignVertical: 'center',
      includeFontPadding: false,
    },
    sendButton: {
      paddingHorizontal: 8,
      paddingVertical: 8,
      justifyContent: 'center',
      alignItems: 'center',
      alignSelf: 'flex-end',
    },
    mediaPreviewContainer: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      backgroundColor: theme.input,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
      flexDirection: 'row',
    },
    mediaPreviewWrapper: {
      width: 56,
      height: 56,
      borderRadius: 8,
      position: 'relative',
      overflow: 'hidden',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
    },
    mediaPreviewThumb: {
      width: '100%',
      height: '100%',
    },
    videoBadgeSmall: {
      position: 'absolute',
      bottom: 4,
      left: 4,
      backgroundColor: theme.overlaySubtle,
      borderRadius: 4,
      padding: 4,
    },
    removeMediaButton: {
      position: 'absolute',
      top: 4,
      right: 4,
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: theme.overlayDark,
      justifyContent: 'center',
      alignItems: 'center',
    },
    uploadingOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: theme.overlayMedium,
      justifyContent: 'center',
      alignItems: 'center',
    },
    editBarContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      paddingVertical: 8,
      backgroundColor: theme.input,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
      gap: 8,
    },
    editBarAccentLine: {
      width: 4,
      height: 28,
      borderRadius: 4,
      backgroundColor: theme.primaryBlue,
    },
    editBarContent: {
      flex: 1,
    },
    cancelEditButton: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: theme.darkGrey,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
