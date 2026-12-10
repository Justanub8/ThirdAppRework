import { t } from '~/locales/i18n';
import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Alert,
  Animated,
  AppState,
  NativeSyntheticEvent,
  NativeScrollEvent,
  TextInput,
} from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { messageApi, emojiApi } from '~/api';
import { mediaApi } from '~/api/mediaApi';
import { IMessage, IMedia, IEmoji, IConversation } from '~/interfaces';
import { PickedMedia } from '~/utils';
import { useAuthStore, useMessageMutation } from '~/hooks';
import { useSocket } from '~/context';
import {
  AROUND_SIZE,
  HIGHLIGHT_MS,
  MARK_READ_THROTTLE_MS,
  PAGE_SIZE,
  ReadReceiptPayload,
  SHOW_SCROLL_BUTTON_OFFSET,
  SEND_TIMEOUT_MS,
  TYPING_EXPIRE_MS,
  createLatestValueThrottle,
  extractMessages,
  getSeqBounds,
  mergeUnique,
  toReplyPreview,
} from './conversationHelpers';

export interface UseConversationLogicParams {
  id: string;
  /**
   * False while the screen's push animation runs and the list is still
   * empty; scrolling to a jumped-to message waits until it's true.
   */
  isListReady?: boolean;
}

export const useConversationLogic = ({
  id,
  isListReady = true,
}: UseConversationLogicParams) => {
  const user = useAuthStore(s => s.user);
  const socket = useSocket();
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const queryClient = useQueryClient();
  const { createMessage } = useMessageMutation();
  const [appState, setAppState] = useState(AppState.currentState);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  /** Loading older messages (top of the chat). */
  const [isFetchingNextPage, setIsFetchingNextPage] = useState<boolean>(false);
  /** Loading newer messages (bottom of the chat, only after a jump). */
  const [isFetchingNewer, setIsFetchingNewer] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  /** More history exists above the loaded window. */
  const [hasOlder, setHasOlder] = useState<boolean>(false);
  /**
   * The loaded window stops before the latest message, i.e. the user jumped
   * to an old message. Live messages aren't appended while this is true.
   */
  const [hasNewer, setHasNewer] = useState<boolean>(false);
  /** seq of the message to flash after a jump. */
  const [highlightSeq, setHighlightSeq] = useState<number | null>(null);
  const [messages, setMessages] = useState<IMessage[]>([]);

  // Draft text / input height / focus state live in ChatInput so keystrokes
  // don't re-render the whole screen.
  const [editingMessage, setEditingMessage] = useState<IMessage | null>(null);
  /** Message being replied to; editing and replying are mutually exclusive. */
  const [replyingTo, setReplyingTo] = useState<IMessage | null>(null);
  const [selectedMedia, setSelectedMedia] = useState<PickedMedia | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const [showScrollButton, setShowScrollButton] = useState(false);
  const [activePlayingVideoId, setActivePlayingVideoId] = useState<
    string | null
  >(null);
  /** Other members currently typing, in the order they started. */
  const [typingUserIds, setTypingUserIds] = useState<string[]>([]);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const listRef = useRef<any>(null);
  const inputRef = useRef<TextInput>(null);
  /**
   * Bumped whenever the whole window is replaced (latest / jump), so results
   * of requests made for the previous window are dropped.
   */
  const requestIdRef = useRef(0);
  const isFetchingRef = useRef(false);
  const isFetchingNewerRef = useRef(false);
  /** Mirrors `hasNewer` for socket/send callbacks without re-subscribing. */
  const hasNewerRef = useRef(false);
  /** Scroll to this seq once the replaced window has rendered. */
  const pendingScrollSeqRef = useRef<number | null>(null);
  /**
   * True from a jump's fetch until its scroll settles. Blocks loading newer
   * messages meanwhile: the list starts at offset 0 (its "start" when
   * inverted), and prepending there would shift the target's index.
   */
  const isJumpingRef = useRef(false);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const messagesRef = useRef<IMessage[]>(messages);
  const typingTimersRef = useRef(
    new Map<string, ReturnType<typeof setTimeout>>(),
  );

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  /** Update one message in place, by a partial patch or a mapper. */
  const patchMessage = useCallback(
    (
      messageId: string,
      patch: Partial<IMessage> | ((m: IMessage) => IMessage),
    ) =>
      setMessages(prev =>
        prev.map(m =>
          m.id !== messageId
            ? m
            : typeof patch === 'function'
            ? patch(m)
            : { ...m, ...patch },
        ),
      ),
    [],
  );

  const updateHasNewer = useCallback((value: boolean) => {
    hasNewerRef.current = value;
    setHasNewer(value);
  }, []);

  useEffect(
    () => () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    },
    [],
  );

  const handleTogglePlayVideo = useCallback((videoId: string) => {
    setActivePlayingVideoId(currentPlayingId => {
      if (currentPlayingId === videoId) {
        return null;
      }
      return videoId;
    });
  }, []);

  const scrollToBottom = useCallback((animated: boolean = true) => {
    requestAnimationFrame(() => {
      listRef.current?.scrollToOffset({ offset: 0, animated });
    });
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('blur', () => {
      setActivePlayingVideoId(null);
    });
    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    if (!socket || !id) return;

    const joinRoom = () => {
      socket.emit('join_conversation', id);
    };

    joinRoom();
    socket.on('connect', joinRoom);

    const typingTimers = typingTimersRef.current;
    const stopTyping = (typerId: string) => {
      const timer = typingTimers.get(typerId);
      if (timer) clearTimeout(timer);
      typingTimers.delete(typerId);
      setTypingUserIds(prev =>
        prev.includes(typerId) ? prev.filter(u => u !== typerId) : prev,
      );
    };

    const handleIncomingMessage = (msg: IMessage) => {
      if (!msg) return;
      const msgConvId = msg.conversationId;
      if (!msgConvId || msgConvId === id) {
        // Their message arrived: they're done typing it.
        const msgSenderId = msg.sender?.id || msg.senderId;
        if (msgSenderId && msgSenderId !== user?.id) stopTyping(msgSenderId);
        // Viewing older history: appending here would skip the messages in
        // between. They load when scrolling down or jumping to latest.
        if (hasNewerRef.current) return;
        setMessages(prev => {
          const msgId = msg.id;
          if (msgId && prev.some(m => m.id === msgId && m.id !== msg.tempId)) {
            return prev;
          }
          const pendingIndex = prev.findIndex(
            m =>
              (msg.tempId &&
                (m.id === msg.tempId || m.tempId === msg.tempId)) ||
              (m.status === 'Sending' &&
                m.senderId === msg.senderId &&
                (m.content || '') === (msg.content || '')),
          );
          if (pendingIndex !== -1) {
            const updated = [...prev];
            updated[pendingIndex] = msg;
            scrollToBottom();
            return updated;
          }
          scrollToBottom();
          return [msg, ...prev];
        });
      }
    };

    const handleUpdatedMessage = (msg: IMessage) => {
      if (!msg || !msg.id) return;
      const msgConvId = msg.conversationId;
      if (!msgConvId || msgConvId === id) {
        setMessages(prev =>
          prev.map(m => {
            if (m.id === msg.id) return { ...m, ...msg };
            // Replies quoting it show the new text / "deleted" state.
            const quoted = m.replyTo;
            if (quoted && quoted.id === msg.id) {
              return {
                ...m,
                replyTo: {
                  ...quoted,
                  content: msg.content ?? quoted.content,
                  status: msg.status ?? quoted.status,
                },
              };
            }
            return m;
          }),
        );
        setReplyingTo(r =>
          r?.id === msg.id && msg.status === 'Deleted' ? null : r,
        );
      }
    };

    const handleUserTyping = (data: {
      userId: string;
      conversationId: string;
      isTyping: boolean;
    }) => {
      if (data?.conversationId !== id || data.userId === user?.id) return;
      if (!data.isTyping) {
        stopTyping(data.userId);
        return;
      }
      const existing = typingTimers.get(data.userId);
      if (existing) clearTimeout(existing);
      typingTimers.set(
        data.userId,
        setTimeout(() => stopTyping(data.userId), TYPING_EXPIRE_MS),
      );
      setTypingUserIds(prev =>
        prev.includes(data.userId) ? prev : [...prev, data.userId],
      );
    };

    // Someone's read cursor moved: patch the cached conversation so every
    // message's seen state re-derives without refetching.
    const handleReadReceipt = (data: ReadReceiptPayload) => {
      if (data?.conversationId !== id) return;
      queryClient.setQueryData<IConversation>(['conversation', id], old => {
        if (!old?.members) return old;
        return {
          ...old,
          members: old.members.map(m =>
            m.userId === data.userId && (m.lastReadSeq ?? 0) < data.lastReadSeq
              ? { ...m, lastReadSeq: data.lastReadSeq }
              : m,
          ),
        };
      });
    };

    socket.on('message', handleIncomingMessage);
    socket.on('message_updated', handleUpdatedMessage);
    socket.on('user_typing', handleUserTyping);
    socket.on('read_receipt', handleReadReceipt);

    return () => {
      socket.emit('leave_conversation', id);
      socket.off('connect', joinRoom);
      socket.off('message', handleIncomingMessage);
      socket.off('message_updated', handleUpdatedMessage);
      socket.off('user_typing', handleUserTyping);
      socket.off('read_receipt', handleReadReceipt);
      typingTimers.forEach(clearTimeout);
      typingTimers.clear();
      setTypingUserIds([]);
    };
  }, [socket, id, user?.id, scrollToBottom, queryClient]);

  // ---- Read receipts -------------------------------------------------------
  // We only ever send the newest seq we've seen: the server stores a single
  // cursor per member, so one call marks every message up to it as read.
  useEffect(() => {
    const sub = AppState.addEventListener('change', setAppState);
    return () => sub.remove();
  }, []);

  const newestSeq = useMemo(
    () => messages.reduce((max, m) => (m.seq && m.seq > max ? m.seq : max), 0),
    [messages],
  );

  const markRead = useMemo(
    () =>
      createLatestValueThrottle((seq: number) => {
        socket?.emit('mark_read', { conversationId: id, seq });
      }, MARK_READ_THROTTLE_MS),
    [socket, id],
  );

  // Send any pending trailing call when leaving the screen.
  useEffect(() => () => markRead.flush(), [markRead]);

  const lastMarkedSeqRef = useRef(0);
  useEffect(() => {
    if (!socket || !isFocused || appState !== 'active' || !newestSeq) return;
    if (newestSeq <= lastMarkedSeqRef.current) return;
    lastMarkedSeqRef.current = newestSeq;
    markRead.call(newestSeq);
  }, [socket, newestSeq, isFocused, appState, markRead]);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: showScrollButton || hasNewer ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [showScrollButton, hasNewer, fadeAnim]);

  /**
   * Replace the list with the newest page (initial load, pull to refresh,
   * returning from older history).
   */
  const loadLatest = useCallback(
    async (isRefreshingFlag: boolean = false) => {
      const requestId = ++requestIdRef.current;
      isJumpingRef.current = false;
      pendingScrollSeqRef.current = null;
      if (!isRefreshingFlag) setIsLoading(true);
      try {
        const res = await messageApi.getMessages(id, 1, PAGE_SIZE);
        if (requestId !== requestIdRef.current) return;
        const body = res.data as any;
        const rawMessages = extractMessages(body);
        const total: number | undefined = body?.pagination?.total;
        setMessages(rawMessages);
        setHasOlder(
          total !== undefined
            ? total > rawMessages.length
            : rawMessages.length >= PAGE_SIZE,
        );
        updateHasNewer(false);
      } catch (error) {
        console.error(error);
      } finally {
        if (requestId === requestIdRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [id, updateHasNewer],
  );

  useEffect(() => {
    loadLatest();
  }, [loadLatest]);

  const handleRefresh = useCallback(() => {
    if (isFetchingRef.current) return;
    setActivePlayingVideoId(null);
    setIsRefreshing(true);
    loadLatest(true);
  }, [loadLatest]);

  /** Older messages, keyed by the oldest loaded seq (stable as new ones arrive). */
  const handleLoadMore = useCallback(async () => {
    if (isFetchingRef.current || !hasOlder || isLoading) return;
    const { oldest } = getSeqBounds(messagesRef.current);
    if (!oldest) return;

    isFetchingRef.current = true;
    const requestId = requestIdRef.current;
    setIsFetchingNextPage(true);
    try {
      const res = await messageApi.getMessagesBefore(id, oldest, PAGE_SIZE);
      if (requestId !== requestIdRef.current) return;
      setMessages(prev => mergeUnique(prev, extractMessages(res.data), 'end'));
      setHasOlder(!!res.data?.hasMore);
    } catch (error) {
      console.error(error);
    } finally {
      isFetchingRef.current = false;
      setIsFetchingNextPage(false);
    }
  }, [id, hasOlder, isLoading]);

  /** Newer messages after a jump, until the window reaches the latest one. */
  const handleLoadNewer = useCallback(async () => {
    if (
      isFetchingNewerRef.current ||
      isJumpingRef.current ||
      !hasNewer ||
      isLoading
    ) {
      return;
    }
    const { newest } = getSeqBounds(messagesRef.current);
    if (!newest) return;

    isFetchingNewerRef.current = true;
    const requestId = requestIdRef.current;
    setIsFetchingNewer(true);
    try {
      const res = await messageApi.getMessagesAfter(id, newest, PAGE_SIZE);
      if (requestId !== requestIdRef.current) return;
      setMessages(prev =>
        mergeUnique(prev, extractMessages(res.data), 'start'),
      );
      updateHasNewer(!!res.data?.hasMore);
    } catch (error) {
      console.error(error);
    } finally {
      isFetchingNewerRef.current = false;
      setIsFetchingNewer(false);
    }
  }, [id, hasNewer, isLoading, updateHasNewer]);

  const flashMessage = useCallback((seq: number) => {
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    setHighlightSeq(seq);
    highlightTimerRef.current = setTimeout(
      () => setHighlightSeq(null),
      HIGHLIGHT_MS,
    );
  }, []);

  /**
   * Scroll to message `seq`, highlighting it. If it isn't loaded, replace the
   * list with a window around it; scrolling then continues in both directions.
   */
  const jumpToSeq = useCallback(
    async (seq: number) => {
      const index = messagesRef.current.findIndex(m => m.seq === seq);
      if (index !== -1) {
        listRef.current?.scrollToIndex({
          index,
          animated: true,
          viewPosition: 0.5,
        });
        flashMessage(seq);
        return;
      }

      const requestId = ++requestIdRef.current;
      isJumpingRef.current = true;
      setIsLoading(true);
      try {
        const res = await messageApi.getMessagesAround(id, seq, AROUND_SIZE);
        if (requestId !== requestIdRef.current) return;
        setActivePlayingVideoId(null);
        pendingScrollSeqRef.current = seq;
        setMessages(res.data?.data || []);
        setHasOlder(!!res.data?.hasOlder);
        updateHasNewer(!!res.data?.hasNewer);
        flashMessage(seq);
      } catch (error: any) {
        if (requestId !== requestIdRef.current) return;
        isJumpingRef.current = false;
        console.error(error);
        Alert.alert(
          t('messaging.conversation.messageNotFoundTitle'),
          error?.response?.data?.message ||
            t('messaging.conversation.messageNotFoundBody'),
        );
      } finally {
        if (requestId === requestIdRef.current) setIsLoading(false);
      }
    },
    [id, flashMessage, updateHasNewer],
  );

  // After a jump replaced the window, scroll once the new data is rendered.
  useEffect(() => {
    if (!isListReady) return;
    const seq = pendingScrollSeqRef.current;
    if (seq === null) return;
    pendingScrollSeqRef.current = null;
    const index = messages.findIndex(m => m.seq === seq);
    const settle = () => {
      // Give the scroll a moment before edge loading may run again.
      setTimeout(() => {
        isJumpingRef.current = false;
      }, 300);
    };
    if (index === -1) {
      settle();
      return;
    }
    requestAnimationFrame(() => {
      Promise.resolve(
        listRef.current?.scrollToIndex({
          index,
          animated: false,
          viewPosition: 0.5,
        }),
      ).finally(settle);
    });
  }, [messages, isListReady]);

  /** The "scroll down" button: also returns to the latest page after a jump. */
  const jumpToLatest = useCallback(async () => {
    if (hasNewerRef.current) {
      await loadLatest();
      scrollToBottom(false);
      return;
    }
    scrollToBottom();
  }, [loadLatest, scrollToBottom]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset } = event.nativeEvent;
      if (contentOffset.y > SHOW_SCROLL_BUTTON_OFFSET) {
        setShowScrollButton(true);
      } else {
        setShowScrollButton(false);
      }
    },
    [],
  );

  const keyExtractor = useCallback(
    (item: IMessage, index: number) => item.id || `msg-${index}`,
    [],
  );

  const handleStartEdit = useCallback((message: IMessage) => {
    if (!message || message.status === 'Deleted') return;
    setReplyingTo(null);
    // ChatInput pre-fills the draft and focuses when editingMessage changes.
    setEditingMessage(message);
  }, []);

  const handleStartReply = useCallback((message: IMessage) => {
    // Only messages the server has confirmed can be quoted.
    if (!message?.id || !message.seq || message.status === 'Deleted') return;
    setEditingMessage(null);
    setReplyingTo(message);
  }, []);

  const handleCancelReply = useCallback(() => setReplyingTo(null), []);

  const handleCancelEdit = useCallback(() => {
    setEditingMessage(null);
    inputRef.current?.clear();
    inputRef.current?.blur();
  }, []);

  const handleDeleteMessage = useCallback(
    async (message: IMessage) => {
      if (!message?.id) return;
      const messageId = message.id;
      const originalStatus = message.status;

      patchMessage(messageId, { status: 'Deleted' });

      try {
        await messageApi.deleteMessage(messageId);
      } catch (error) {
        console.error('Lỗi xoá tin nhắn:', error);
        patchMessage(messageId, { status: originalStatus });
      }
    },
    [patchMessage],
  );

  const handlePinMessage = useCallback(
    async (message: IMessage) => {
      if (!message?.id) return;
      const messageId = message.id;
      const isPinned = message.status === 'Pinned';
      const nextStatus = isPinned ? 'None' : 'Pinned';
      const originalStatus = message.status;

      patchMessage(messageId, { status: nextStatus });

      try {
        await messageApi.pinMessage({
          messageId,
          status: nextStatus,
        });
        console.log(isPinned ? 'Đã bỏ ghim tin nhắn' : 'Đã ghim tin nhắn');
      } catch (error) {
        console.error('Lỗi ghim/bỏ ghim tin nhắn:', error);
        patchMessage(messageId, { status: originalStatus });
      }
    },
    [patchMessage],
  );

  const handleReact = useCallback(
    async (message: IMessage, emoji: string) => {
      if (!message?.id) return;
      const messageId = message.id;
      const existingUserEmoji = message.emojis?.find(
        e => e.senderId === user?.id,
      );

      // Nếu click lại đúng emoji mình đã thả -> gỡ bỏ
      if (existingUserEmoji?.content === emoji) {
        setMessages(prev =>
          prev.map(m => {
            if (m.id !== messageId) return m;
            return {
              ...m,
              emojis: (m.emojis || []).filter(e => e.senderId !== user?.id),
            };
          }),
        );
        try {
          await emojiApi.deleteEmoji({ messageId });
        } catch (error) {
          console.error('[handleReact] Lỗi khi gỡ reaction:', error);
        }
        return;
      }

      if (!user?.id) return;

      // Optimistic update emoji
      const optimisticEmoji: IEmoji = {
        messageId,
        content: emoji,
        senderId: user.id,
        sender: {
          id: user.id,
          username: user.username,
          name: user.name,
          avatarUrl: user.avatarUrl,
        },
      };

      setMessages(prev =>
        prev.map(m => {
          if (m.id !== messageId) return m;
          const currentEmojis = m.emojis || [];
          const filtered = currentEmojis.filter(e => e.senderId !== user?.id);
          return {
            ...m,
            emojis: [...filtered, optimisticEmoji],
          };
        }),
      );

      try {
        const res = await emojiApi.createEmoji({
          messageId,
          content: emoji,
        });

        const createdEmoji: IEmoji =
          (res.data as any)?.data || res.data || optimisticEmoji;

        setMessages(prev =>
          prev.map(m => {
            if (m.id !== messageId) return m;
            const currentEmojis = m.emojis || [];
            const filtered = currentEmojis.filter(e => e.senderId !== user?.id);
            return {
              ...m,
              emojis: [...filtered, createdEmoji],
            };
          }),
        );
      } catch (error: any) {
        console.error('[handleReact] Lỗi cập nhật reaction:', error);
      }
    },
    [user],
  );

  /** Called by ChatInput only when the local typing state flips. */
  const handleTypingChange = useCallback(
    (isTyping: boolean) => {
      if (!socket || !id) return;
      socket.emit('typing', { conversationId: id, isTyping });
    },
    [socket, id],
  );

  /**
   * Deliver an (optimistic) message: over the socket when connected, with a
   * 10s failure timeout, otherwise through the HTTP mutation. `localId` is the
   * id of the optimistic message in the list to update.
   */
  const dispatchMessage = useCallback(
    (
      localId: string,
      payload: {
        content: string;
        mediaIds?: string[];
        media?: IMedia[];
        replyToId?: string;
        tempId: string;
      },
    ) => {
      const { content, mediaIds, media, replyToId, tempId } = payload;
      if (socket && socket.connected) {
        socket.emit('message', {
          conversationId: id,
          content,
          senderId: user?.id,
          mediaId: mediaIds,
          media,
          tempId,
          replyToId,
        });

        // No echo within 10s: treat as failed.
        setTimeout(() => {
          patchMessage(localId, m =>
            m.status === 'Sending' ? { ...m, status: 'Failed' } : m,
          );
        }, SEND_TIMEOUT_MS);
        return;
      }

      createMessage.mutate(
        {
          conversationId: id,
          content,
          mediaId: mediaIds,
          replyToId,
          tempId,
        } as any,
        {
          onSuccess: (data: any) => {
            const newMsg: IMessage = data.data || data;
            patchMessage(localId, () => newMsg);
            scrollToBottom();
          },
          onError: () => patchMessage(localId, { status: 'Failed' }),
        },
      );
    },
    [socket, id, user?.id, createMessage, patchMessage, scrollToBottom],
  );

  /**
   * Sends (or saves an edit of) `rawContent`. Resolves true when the draft was
   * consumed and the input should be cleared.
   */
  const handleSend = useCallback(
    async (rawContent: string): Promise<boolean> => {
      if (editingMessage) {
        const content = rawContent.trim();
        if (!content) {
          handleCancelEdit();
          return true;
        }

        const messageId = editingMessage.id;
        if (!messageId) {
          handleCancelEdit();
          return true;
        }

        try {
          await messageApi.editMessage({
            messageId,
            content,
            status: 'Edited',
          });
          patchMessage(messageId, { content, status: 'Edited' });
        } catch (error) {
          console.error('Lỗi chỉnh sửa tin nhắn:', error);
        } finally {
          handleCancelEdit();
        }
        return true;
      }

      const content = rawContent.trim();
      if (!content && !selectedMedia) return false;
      if (isUploading) return false;
      setActivePlayingVideoId(null);

      // Viewing older history: return to the latest messages first, or the
      // new message would sit right after a gap.
      if (hasNewerRef.current) {
        await loadLatest();
      }

      let uploadedMediaId: string | undefined;
      let uploadedMediaObj: IMedia | undefined;

      if (selectedMedia) {
        try {
          setIsUploading(true);
          const uploadRes = await mediaApi.uploadImage(
            selectedMedia.uri,
            undefined,
            undefined,
            selectedMedia.type === 'video',
            selectedMedia.filename || undefined,
          );
          uploadedMediaId = uploadRes.media?.id;
          uploadedMediaObj = uploadRes.media || {
            url: uploadRes.url,
            type: selectedMedia.type,
          };
        } catch (error) {
          console.error('Lỗi upload media trong chat:', error);
          setIsUploading(false);
          return false;
        }
      }

      const mediaIds = uploadedMediaId ? [uploadedMediaId] : undefined;
      const mediaList = uploadedMediaObj ? [uploadedMediaObj] : undefined;
      const replyToId = replyingTo?.id;
      const replyTo = replyingTo ? toReplyPreview(replyingTo) : null;

      const tempId = `temp-${Date.now()}`;
      const optimisticMessage: IMessage = {
        id: tempId,
        tempId,
        conversationId: id,
        content: content || '',
        senderId: user?.id,
        sender: user
          ? {
              id: user.id,
              username: user.username,
              name: user.name,
              avatarUrl: user.avatarUrl,
            }
          : undefined,
        media: mediaList,
        replyToId,
        replyTo,
        createdAt: new Date().toISOString(),
        status: 'Sending',
      };

      setMessages(prev => [optimisticMessage, ...prev]);
      setSelectedMedia(null);
      setReplyingTo(null);
      setIsUploading(false);
      scrollToBottom();

      dispatchMessage(tempId, {
        content: content || '',
        mediaIds,
        media: mediaList,
        replyToId,
        tempId,
      });
      return true;
    },
    [
      editingMessage,
      handleCancelEdit,
      selectedMedia,
      isUploading,
      id,
      user,
      scrollToBottom,
      dispatchMessage,
      patchMessage,
      loadLatest,
      replyingTo,
    ],
  );

  const handleRetryMessage = useCallback(
    (failedMessage: IMessage) => {
      if (!failedMessage?.id) return;
      const targetId = failedMessage.id;
      const tempId = failedMessage.tempId || targetId;

      patchMessage(targetId, { status: 'Sending' });
      scrollToBottom();

      const mediaIds = failedMessage.media?.map(m => m.id).filter(Boolean) as
        | string[]
        | undefined;

      dispatchMessage(targetId, {
        content: failedMessage.content || '',
        mediaIds,
        media: failedMessage.media,
        replyToId: failedMessage.replyToId || undefined,
        tempId,
      });
    },
    [dispatchMessage, patchMessage, scrollToBottom],
  );

  return {
    messages,
    setMessages,
    isLoading,
    isRefreshing,
    isFetchingNextPage,
    isFetchingNewer,
    hasOlder,
    hasNewer,
    highlightSeq,
    editingMessage,
    setEditingMessage,
    replyingTo,
    handleStartReply,
    handleCancelReply,
    selectedMedia,
    setSelectedMedia,
    isUploading,
    showScrollButton,
    fadeAnim,
    activePlayingVideoId,
    listRef,
    inputRef,
    user,
    typingUserIds,

    loadLatest,
    jumpToSeq,
    jumpToLatest,
    handleRefresh,
    handleLoadMore,
    handleLoadNewer,
    handleScroll,
    handleTogglePlayVideo,
    handleStartEdit,
    handleCancelEdit,
    handleDeleteMessage,
    handlePinMessage,
    handleReact,
    handleSend,
    handleRetryMessage,
    handleTypingChange,
    scrollToBottom,
    keyExtractor,
  };
};
