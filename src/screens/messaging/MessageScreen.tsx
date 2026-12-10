import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { FlashList, ListRenderItem } from '@shopify/flash-list';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import React, { useCallback, useMemo, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from '@react-navigation/native';
import { Typography } from '~/constants';
import { BaseText } from '~/components/rn-components';
import { SizedBox } from '~/components/separate-components';
import { TextButton } from '~/components/buttons';
import { DismissKeyboardView, PrimaryInput } from '~/components/inputs';
import { NoteIcon, SearchLightIcon } from '~/assets/svgs';
import Note from '~/components/note/Note';
import Chat from '~/components/chat/Chat';
import { conversationApi } from '~/api';
import { useAuthStore } from '~/hooks/useAuthStore';
import { useTheme, Theme } from '~/hooks';
import { useSocket } from '~/context';
import { Navigation } from '~/utils';
import { IConversation } from '~/interfaces';

const keyExtractor = (conv: IConversation, index: number) =>
  conv.id || `conv-${index}`;
const goToNewMessage = () => {
  Navigation.goToNewMessage();
};

const MessageScreen = () => {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const styles = useMemo(() => getStyles(theme), [theme]);
  const user = useAuthStore(state => state.user);
  const queryClient = useQueryClient();
  const socket = useSocket();

  const { data: rawConversations, refetch } = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const response = await conversationApi.getConversations();
      return response.data?.data || [];
    },
  });

  useEffect(() => {
    if (!socket) return;

    const handleConversationUpdated = (payload: {
      conversationId: string;
      lastMessage: any;
      updatedAt?: string;
    }) => {
      queryClient.setQueryData(
        ['conversations'],
        (old: IConversation[] | undefined) => {
          if (!old) return old;
          const found = old.some(conv => conv.id === payload.conversationId);
          if (!found) {
            refetch();
            return old;
          }
          return old.map(conv => {
            if (conv.id === payload.conversationId) {
              return {
                ...conv,
                lastSeq: payload.lastMessage?.seq ?? conv.lastSeq,
                lastMessage: payload.lastMessage,
                lastMessageId: payload.lastMessage?.id,
                updatedAt: (payload.updatedAt || new Date()) as any,
              };
            }
            return conv;
          });
        },
      );
    };

    // My cursor moved (on this or another device) -> clear the unread state.
    const handleReadReceipt = (data: {
      conversationId: string;
      userId: string;
      lastReadSeq: number;
    }) => {
      if (data?.userId !== user?.id) return;
      queryClient.setQueryData(
        ['conversations'],
        (old: IConversation[] | undefined) =>
          old?.map(conv =>
            conv.id !== data.conversationId
              ? conv
              : {
                  ...conv,
                  members: conv.members.map(m =>
                    m.userId === data.userId &&
                    (m.lastReadSeq ?? 0) < data.lastReadSeq
                      ? { ...m, lastReadSeq: data.lastReadSeq }
                      : m,
                  ),
                },
          ),
      );
    };

    // I deleted this chat (possibly on another device) -> drop it from the inbox.
    const handleConversationRemoved = (data: { conversationId: string }) => {
      queryClient.setQueryData(
        ['conversations'],
        (old: IConversation[] | undefined) =>
          old?.filter(conv => conv.id !== data?.conversationId),
      );
    };

    socket.on('conversation_updated', handleConversationUpdated);
    socket.on('read_receipt', handleReadReceipt);
    socket.on('conversation_removed', handleConversationRemoved);

    return () => {
      socket.off('conversation_updated', handleConversationUpdated);
      socket.off('read_receipt', handleReadReceipt);
      socket.off('conversation_removed', handleConversationRemoved);
    };
  }, [socket, queryClient, refetch, user?.id]);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

  const conversations = useMemo(() => {
    const list = rawConversations || [];
    return [...list].sort((a: IConversation, b: IConversation) => {
      const timeA = new Date(
        a.lastMessage?.createdAt || a.updatedAt || a.createdAt || 0,
      ).getTime();
      const timeB = new Date(
        b.lastMessage?.createdAt || b.updatedAt || b.createdAt || 0,
      ).getTime();
      return timeB - timeA;
    });
  }, [rawConversations]);

  const userId = user?.id;
  const renderItem = useCallback<ListRenderItem<IConversation>>(
    ({ item }) => (
      <View style={styles.chatItem}>
        <Chat conversation={item} currentUserId={userId} />
      </View>
    ),
    [styles.chatItem, userId],
  );

  const listHeader = useMemo(
    () => (
      <>
        <View style={styles.header}>
          <View style={styles.headerPlaceholder} />
          <BaseText typography={Typography.bodyBold.xxxLarge} numberOfLines={1}>
            {user?.username || 'Message'}
          </BaseText>
          <TouchableOpacity onPress={goToNewMessage}>
            <NoteIcon width={24} height={24} />
          </TouchableOpacity>
        </View>
        <SizedBox height={24} />
        <PrimaryInput
          LeftComponent={SearchLightIcon}
          placeholder={t('messaging.messageScreen.searchPlaceholder')}
        />
        <SizedBox height={16} />
        <View>
          <Note />
        </View>
        <SizedBox height={24} />
        <View style={styles.sectionHeader}>
          <BaseText typography={Typography.bodyBold.large}>
            {t('messaging.messageScreen.messages')}
          </BaseText>
          <BaseText
            typography={Typography.bodyRegular.medium}
            color={theme.charcoal}
          >
            {t('messaging.messageScreen.requests')}
          </BaseText>
        </View>
        <SizedBox height={24} />
      </>
    ),
    [styles, theme.charcoal, user?.username, t],
  );

  const listFooter = useMemo(
    () => (
      <>
        <SizedBox height={24} />
        <View>
          <BaseText typography={Typography.bodyBold.large}>
            {t('messaging.messageScreen.suggestions')}
          </BaseText>
        </View>
        <SizedBox height={24} />
        <SizedBox height={24} />
        <View style={styles.sectionHeader}>
          <BaseText typography={Typography.bodyBold.large}>
            {t('messaging.messageScreen.suggestedAccounts')}
          </BaseText>
          <TextButton
            title={t('messaging.messageScreen.seeAll')}
            color={theme.blue}
            typography={Typography.bodyRegular.medium}
          />
        </View>
        <SizedBox height={24} />
        <SizedBox height={24} />
      </>
    ),
    [styles.sectionHeader, theme.blue, t],
  );

  return (
    <SafeAreaView style={styles.container}>
      <DismissKeyboardView style={styles.flex}>
        <FlashList
          data={conversations}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          ListHeaderComponent={listHeader}
          ListFooterComponent={listFooter}
          contentContainerStyle={styles.scrollContent}
        />
      </DismissKeyboardView>
    </SafeAreaView>
  );
};

const getStyles = (theme: Theme) =>
  StyleSheet.create({
    flex: {
      flex: 1,
    },
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      paddingHorizontal: 8,
    },
    header: {
      alignItems: 'center',
      borderWidth: 1,
      borderColor: theme.border,
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    headerPlaceholder: {
      width: 24,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    chatItem: {
      marginBottom: 16,
    },
  });

export default MessageScreen;
