import {
  View,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { conversationApi } from '~/api';
import { ArrowToLeft, CallIcon, VideoCallIcon } from '~/assets/svgs';
import { BaseText } from '~/components/rn-components';
import { DismissKeyboardView } from '~/components/inputs';
import { Avatar } from '~/components/avatar';
import { AuthenticatedStackParamList } from '~/navigation/types';
import { Navigation, timeAgo } from '~/utils';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { IMessage } from '~/interfaces';
import Message from '~/components/message/Message';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Typography } from '~/constants';
import { useTheme, Theme } from '~/hooks';
import { useOnlineStatus, useCall } from '~/context';
import { useQuery } from '@tanstack/react-query';
import { useConversationLogic } from './hooks/useConversationLogic';
import ChatInput from './components/ChatInput';
import ClipBoard from '@react-native-clipboard/clipboard';

type RouteProps = RouteProp<AuthenticatedStackParamList, 'Conversation'>;
type NavProps = NativeStackNavigationProp<
  AuthenticatedStackParamList,
  'Conversation'
>;

// Module-level so their identity is stable and React.memo(Message) can bail out.
const copyMessage = (message: IMessage) => {
  if (message.content) {
    ClipBoard.setString(message.content);
  }
};
const noop = () => {};
const EMPTY_MESSAGES: IMessage[] = [];
/** Fallback in case `transitionEnd` never fires (e.g. no animation). */
const TRANSITION_FALLBACK_MS = 600;

const Conversation = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NavProps>();
  const { startCall } = useCall();
  const {
    id = '',
    name: initialName,
    imageUrl: initialImageUrl,
    jump,
  } = route.params || {};

  // Rendering 20 message rows during the push animation blocks the JS thread
  // and drops frames. The first page is still fetched right away; the rows
  // just render once the transition has finished.
  const [isTransitionDone, setIsTransitionDone] = useState(false);
  useEffect(() => {
    const done = () => setIsTransitionDone(true);
    const timer = setTimeout(done, TRANSITION_FALLBACK_MS);
    const unsubscribe = navigation.addListener('transitionEnd', e => {
      if (!e.data.closing) done();
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [navigation]);

  const {
    messages,
    isLoading,
    isRefreshing,
    isFetchingNextPage,
    isFetchingNewer,
    hasNewer,
    highlightSeq,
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
    editingMessage,
    replyingTo,
    handleStartReply,
    handleCancelReply,
    handleStartEdit,
    handleCancelEdit,
    handleDeleteMessage,
    handlePinMessage,
    handleReact,
    handleRefresh,
    handleLoadMore,
    handleLoadNewer,
    jumpToSeq,
    jumpToLatest,
    handleScroll,
    handleTogglePlayVideo,
    handleSend,
    handleRetryMessage,
    handleTypingChange,
    keyExtractor,
  } = useConversationLogic({ id, isListReady: isTransitionDone });
  const listData = isTransitionDone ? messages : EMPTY_MESSAGES;

  // Jump requested via Navigation.goToConversationAt (search, pinned list).
  // Keyed on `at` so tapping the same message twice still jumps; the param is
  // cleared so it doesn't re-fire.
  const jumpAt = jump?.at;
  const jumpSeq = jump?.seq;
  useEffect(() => {
    if (jumpAt === undefined || jumpSeq === undefined) return;
    jumpToSeq(jumpSeq);
    navigation.setParams({ jump: undefined });
  }, [jumpAt, jumpSeq, jumpToSeq, navigation]);

  const renderFooter = useCallback(() => {
    if (!isFetchingNextPage) return null;
    return (
      <View style={styles.footerLoading}>
        <ActivityIndicator size="small" color={theme.subtext} />
      </View>
    );
  }, [isFetchingNextPage, styles.footerLoading, theme.subtext]);

  // Inverted list: the header renders at the bottom, where newer pages load.
  const renderHeader = useCallback(() => {
    if (!isFetchingNewer) return null;
    return (
      <View style={styles.footerLoading}>
        <ActivityIndicator size="small" color={theme.subtext} />
      </View>
    );
  }, [isFetchingNewer, styles.footerLoading, theme.subtext]);

  const { data: conversationData } = useQuery({
    queryKey: ['conversation', id],
    queryFn: async () => {
      const res = await conversationApi.getConversationById(id);
      return res.data?.data || (res.data as any);
    },
    enabled: !!id,
  });

  const currentUserId = user?.id;
  const otherMember =
    conversationData?.members?.find(m => m.userId !== currentUserId) ||
    conversationData?.members?.[0];
  const otherUser = otherMember?.user;

  // Presence (already filtered by both users' privacy settings on the server).
  // Not shown for groups: "the first other member is online" is misleading.
  const { isOnline: isOtherUserOnline, lastActive: otherLastActive } =
    useOnlineStatus(conversationData?.isGroup ? undefined : otherUser?.id);
  const activeStatusText = isOtherUserOnline
    ? t('messaging.conversation.activeNow')
    : otherLastActive
    ? t('messaging.conversation.activeAgo', {
        time: timeAgo(otherLastActive, t('common.time.justNowLower')),
      })
    : null;

  const groupMembers =
    conversationData?.members?.filter(m => m.userId !== currentUserId) || [];
  const fallbackGroupName = groupMembers
    .map(m => m.nickname || m.user?.name || m.user?.username)
    .filter(Boolean)
    .join(', ');

  const displayName =
    conversationData?.name ||
    conversationData?.nickname ||
    initialName ||
    (conversationData?.isGroup
      ? fallbackGroupName
      : otherMember?.nickname || otherUser?.name || otherUser?.username) ||
    'Unknown';
  const displayAvatar =
    conversationData?.avatarUrl ||
    initialImageUrl ||
    otherUser?.avatarUrl ||
    otherUser?.imageUrl;

  const nicknameMap = useMemo(() => {
    const map = new Map<string, string>();
    conversationData?.members?.forEach(m => {
      const nick = m.nickname?.trim();
      if (m.userId && nick) {
        map.set(m.userId, nick);
      }
    });
    return map;
  }, [conversationData?.members]);

  // Instagram-style receipt: only under the newest message, and only if it's
  // mine. Status is derived from the other members' read cursors.
  const receipt = useMemo(() => {
    const newest = messages[0];
    const members = conversationData?.members;
    if (!newest?.id || !newest.seq || !currentUserId || !members) return null;
    const newestSenderId = newest.sender?.id || newest.senderId;
    if (newestSenderId !== currentUserId) return null;

    const others = members.filter(m => m.userId !== currentUserId);
    const seenBy = others.filter(m => (m.lastReadSeq ?? 0) >= newest.seq!);

    let label = t('messaging.conversation.receiptSent');
    if (seenBy.length > 0) {
      if (!conversationData?.isGroup) {
        label = t('messaging.conversation.receiptSeen');
      } else if (seenBy.length === others.length) {
        label = t('messaging.conversation.receiptSeenByEveryone');
      } else {
        const names = seenBy.map(
          m => m.nickname || m.user?.name || m.user?.username || '',
        );
        label =
          names.length > 3
            ? t('messaging.conversation.receiptSeenByMore', {
                names: names.slice(0, 3).join(', '),
                count: names.length - 3,
              })
            : t('messaging.conversation.receiptSeenBy', {
                names: names.join(', '),
              });
      }
    }
    return { messageId: newest.id, label };
  }, [messages, conversationData, currentUserId, t]);

  const typingText = useMemo(() => {
    if (typingUserIds.length === 0) return null;
    if (!conversationData?.isGroup)
      return t('messaging.conversation.typing', { name: displayName });
    const names = typingUserIds.map(uid => {
      const m = conversationData?.members?.find(x => x.userId === uid);
      return (
        m?.nickname ||
        m?.user?.name ||
        m?.user?.username ||
        t('messaging.conversation.someone')
      );
    });
    const who =
      names.length === 1
        ? names[0]
        : names.length === 2
        ? t('messaging.conversation.typingTwo', {
            first: names[0],
            second: names[1],
          })
        : t('messaging.conversation.typingMany', {
            first: names[0],
            second: names[1],
            count: names.length - 2,
          });
    return t('messaging.conversation.typing', { name: who });
  }, [typingUserIds, conversationData, displayName, t]);

  const renderItem = useCallback(
    ({ item, index }: { item: IMessage; index: number }) => {
      const previous =
        index < messages.length - 1 ? messages[index + 1] : undefined;
      const senderId =
        item.sender?.id ||
        (typeof item.senderId === 'string'
          ? item.senderId
          : (item.senderId as any)?.id);
      const senderNickname = senderId ? nicknameMap.get(senderId) : undefined;

      const message = (
        <Message
          item={item}
          previous={previous}
          senderNickname={senderNickname}
          isRefreshing={isRefreshing}
          currentUserId={user?.id}
          activePlayingVideoId={activePlayingVideoId}
          onTogglePlayVideo={handleTogglePlayVideo}
          onCopy={copyMessage}
          onDelete={handleDeleteMessage}
          onForward={noop}
          onPin={handlePinMessage}
          onReply={handleStartReply}
          onPressReplyQuote={jumpToSeq}
          onSelectEmoji={handleReact}
          onEdit={handleStartEdit}
          onRetry={handleRetryMessage}
          receiptLabel={
            receipt && item.id === receipt.messageId ? receipt.label : undefined
          }
        />
      );
      return item.seq !== undefined && item.seq === highlightSeq ? (
        <View style={styles.highlighted}>{message}</View>
      ) : (
        message
      );
    },
    [
      messages,
      highlightSeq,
      styles.highlighted,
      receipt,
      nicknameMap,
      isRefreshing,
      user?.id,
      activePlayingVideoId,
      handleTogglePlayVideo,
      handleStartEdit,
      handleDeleteMessage,
      handlePinMessage,
      handleReact,
      handleRetryMessage,
      handleStartReply,
      jumpToSeq,
    ],
  );

  // "Đang trả lời <name>" in the input bar; nickname wins, like in the list.
  const replyingToName = useMemo(() => {
    if (!replyingTo) return undefined;
    const senderId = replyingTo.sender?.id || replyingTo.senderId;
    if (senderId && senderId === currentUserId)
      return t('messaging.conversation.yourself');
    return (
      (senderId && nicknameMap.get(senderId)) ||
      replyingTo.sender?.name ||
      replyingTo.sender?.username ||
      undefined
    );
  }, [replyingTo, currentUserId, nicknameMap, t]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => Navigation.pop()}
          style={styles.zIndex1}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowToLeft height={24} width={24} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.headerUser}
          onPress={() => {
            Navigation.goToConversationDetail(id, displayName, displayAvatar);
          }}
          disabled={!otherUser?.id}
          activeOpacity={0.8}
        >
          <Avatar
            url={displayAvatar}
            size={36}
            disabled
            isOnline={isOtherUserOnline}
          />
          <View style={styles.headerTitle}>
            <BaseText typography={Typography.bodyBold.medium} numberOfLines={1}>
              {displayName}
            </BaseText>
            {activeStatusText ? (
              <BaseText
                typography={Typography.bodyRegular.xSmall}
                color={isOtherUserOnline ? theme.activeGreen : theme.subtext}
                numberOfLines={1}
              >
                {activeStatusText}
              </BaseText>
            ) : null}
          </View>
        </TouchableOpacity>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => {
              if (otherUser?.id) {
                startCall(otherUser.id, 'audio', {
                  name: displayName,
                  avatarUrl: displayAvatar,
                });
              }
            }}
            disabled={!otherUser?.id}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.7}
          >
            <CallIcon height={22} width={22} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => {
              if (otherUser?.id) {
                startCall(otherUser.id, 'video', {
                  name: displayName,
                  avatarUrl: displayAvatar,
                });
              }
            }}
            disabled={!otherUser?.id}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.7}
          >
            <VideoCallIcon height={22} width={22} />
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <DismissKeyboardView style={styles.flex1}>
          <FlashList
            ref={listRef}
            inverted={true}
            data={listData}
            extraData={activePlayingVideoId}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            onScroll={handleScroll}
            scrollEventThrottle={16}
            // Not wired until rows render: an empty list would fire these
            // immediately and load extra pages nobody has scrolled to.
            onEndReached={isTransitionDone ? handleLoadMore : undefined}
            onEndReachedThreshold={0.3}
            ListFooterComponent={renderFooter}
            onStartReached={isTransitionDone ? handleLoadNewer : undefined}
            onStartReachedThreshold={0.3}
            ListHeaderComponent={renderHeader}
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
          />
          {typingText ? (
            <View style={styles.typingContainer}>
              <BaseText
                typography={Typography.bodyRegular.xSmall}
                color={theme.subtext}
                numberOfLines={1}
              >
                {typingText}
              </BaseText>
            </View>
          ) : null}
          <ChatInput
            inputRef={inputRef}
            editingMessage={editingMessage}
            replyingTo={replyingTo}
            replyingToName={replyingToName}
            selectedMedia={selectedMedia}
            isUploading={isUploading}
            onCancelEdit={handleCancelEdit}
            onCancelReply={handleCancelReply}
            onSelectMedia={setSelectedMedia}
            onSend={handleSend}
            onTypingChange={handleTypingChange}
          />
          <Animated.View
            style={[styles.fabContainer, { opacity: fadeAnim }]}
            pointerEvents={showScrollButton || hasNewer ? 'auto' : 'none'}
          >
            <TouchableOpacity style={styles.fabButton} onPress={jumpToLatest}>
              <ArrowToLeft
                height={24}
                width={24}
                style={styles.fabArrowRotated}
              />
            </TouchableOpacity>
          </Animated.View>
        </DismissKeyboardView>
      </KeyboardAvoidingView>
      {(isLoading || !isTransitionDone) && !isRefreshing && (
        <View style={[StyleSheet.absoluteFill, styles.loadingOverlay]}>
          <ActivityIndicator size="large" color={theme.black} />
        </View>
      )}
    </SafeAreaView>
  );
};

export default memo(Conversation);

const getStyles = (theme: Theme) =>
  StyleSheet.create({
    headerTitle: {
      flexDirection: 'column',
      maxWidth: 150,
    },
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    flex1: {
      flex: 1,
    },
    header: {
      alignItems: 'center',
      justifyContent: 'space-between',
      flexDirection: 'row',
      paddingHorizontal: 16,
      borderWidth: 1,
      borderColor: theme.border,
      height: 60,
    },
    headerUser: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      zIndex: 1,
    },
    headerBtn: {
      padding: 4,
    },
    zIndex1: {
      zIndex: 1,
    },
    listContent: {
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 8,
    },
    fabContainer: {
      position: 'absolute',
      bottom: 60,
      right: 16,
      zIndex: 10,
    },
    fabButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: theme.darkGrey,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: theme.black,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 6,
      elevation: 4,
    },
    loadingOverlay: {
      justifyContent: 'center',
      alignItems: 'center',
      top: 48,
    },
    footerLoading: {
      paddingVertical: 12,
      alignItems: 'center',
    },
    highlighted: {
      backgroundColor: `${theme.primaryBlue}33`,
      borderRadius: 12,
    },
    typingContainer: {
      paddingHorizontal: 16,
      paddingVertical: 4,
    },
    fabArrowRotated: {
      transform: [{ rotate: '-90deg' }],
    },
  });
