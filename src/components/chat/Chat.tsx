import { View, StyleSheet, Button, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import React, { memo, useCallback, useMemo } from 'react';
import dayjs from 'dayjs';
import { Typography } from '~/constants';
import { BaseText } from '~/components/rn-components';
import { Avatar } from '~/components/avatar';
import { CrossIcon } from '~/assets/svgs';
import { Navigation } from '~/utils';
import { IConversation } from '~/interfaces';
import { Theme, useTheme } from '~/hooks';
import { useOnlineStatus } from '~/context';

interface ChatProps {
  conversation: IConversation;
  currentUserId?: string;
}

const Chat = ({ conversation, currentUserId }: ChatProps) => {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const styles = useMemo(() => getStyles(theme), [theme]);

  const { displayName, avatarUri } = useMemo(() => {
    const otherMember =
      conversation.members?.find(m => m.userId !== currentUserId) ||
      conversation.members?.[0];
    const otherUser = otherMember?.user;

    let name = 'Unknown';
    if (conversation.isGroup) {
      if (conversation.name) {
        name = conversation.name;
      } else {
        name =
          conversation.members
            ?.filter(m => m.userId !== currentUserId)
            .map(m => m.nickname || m.user?.name || m.user?.username)
            .filter(Boolean)
            .join(', ') || t('messaging.chat.unknownGroup');
      }
    } else {
      name =
        conversation.nickname ||
        otherMember?.nickname ||
        otherUser?.name ||
        otherUser?.username ||
        t('messaging.chat.accountMissing');
    }

    const avatar = conversation.isGroup
      ? conversation.avatarUrl || otherUser?.avatarUrl || otherUser?.imageUrl
      : otherUser?.avatarUrl || otherUser?.imageUrl;
    return { displayName: name, avatarUri: avatar };
  }, [conversation, currentUserId, t]);

  const conversationId = conversation.id || '';
  const lastMessage = conversation.lastMessage;
  const previewText = !lastMessage
    ? conversation.isGroup
      ? t('messaging.chat.groupCreated')
      : t('messaging.chat.startChat')
    : lastMessage.status === 'Deleted'
    ? t('messaging.chat.messageRecalled')
    : lastMessage.content || t('messaging.chat.sentContent');
  const otherUserId = conversation.isGroup
    ? undefined
    : conversation.members?.find(m => m.userId !== currentUserId)?.userId;
  const { isOnline } = useOnlineStatus(otherUserId);

  // Unread = there's a message newer than my read cursor that I didn't send.
  const isUnread = useMemo(() => {
    const me = conversation.members?.find(m => m.userId === currentUserId);
    const lastSeq = conversation.lastSeq ?? conversation.lastMessage?.seq ?? 0;
    const lastSenderId =
      conversation.lastMessage?.sender?.id ||
      conversation.lastMessage?.senderId;
    return (
      !!me && lastSenderId !== currentUserId && lastSeq > (me.lastReadSeq ?? 0)
    );
  }, [conversation, currentUserId]);
  const targetDate =
    conversation.lastMessage?.createdAt || conversation.createdAt;
  const timeDisplay = useMemo(() => {
    const d = dayjs(targetDate || new Date());
    return d.isSame(dayjs(), 'day')
      ? d.format('HH:mm')
      : d.format('DD/MM/YYYY');
  }, [targetDate]);

  const handlePress = useCallback(() => {
    Navigation.goToConversation(conversationId, displayName, avatarUri);
  }, [conversationId, displayName, avatarUri]);

  return (
    <TouchableOpacity style={styles.chatContainer} onPress={handlePress}>
      <View style={styles.leftRow}>
        <Avatar url={avatarUri} size={56} disabled isOnline={isOnline} />
        <View style={styles.infoColumn}>
          <BaseText
            typography={
              isUnread ? Typography.bodyBold.large : Typography.bodyBold.medium
            }
            numberOfLines={1}
            style={styles.displayName}
          >
            {displayName}
          </BaseText>
          <View style={styles.messageRow}>
            <BaseText
              typography={
                isUnread
                  ? Typography.bodyBold.medium
                  : Typography.bodyRegular.medium
              }
              color={isUnread ? theme.text : theme.textSecondary}
              numberOfLines={1}
              style={styles.messagePreview}
            >
              {previewText}
            </BaseText>
            <BaseText
              typography={Typography.bodyRegular.medium}
              color={isUnread ? theme.text : theme.textSecondary}
            >
              {timeDisplay}
            </BaseText>
          </View>
        </View>
      </View>

      {isUnread ? <View style={styles.unreadDot} /> : null}

      {false ? (
        <View style={styles.actionRow}>
          <View style={styles.followButton}>
            <Button title={t('messaging.chat.follow')} color={'#FFFFFF'} />
          </View>
          <TouchableOpacity>
            <CrossIcon height={24} width={24} />
          </TouchableOpacity>
        </View>
      ) : null}
    </TouchableOpacity>
  );
};

const getStyles = (theme: Theme) =>
  StyleSheet.create({
    chatContainer: {
      backgroundColor: theme.background,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 8,
      paddingHorizontal: 16,
    },
    leftRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      flex: 1,
    },
    infoColumn: {
      flex: 1,
    },
    displayName: {
      maxWidth: '75%',
    },
    messageRow: {
      flexDirection: 'row',
      gap: 16,
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    messagePreview: {
      width: '60%',
    },
    unreadDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      marginLeft: 8,
      backgroundColor: theme.blue,
    },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    followButton: {
      borderColor: '#000000',
      borderWidth: 1,
      borderRadius: 16,
      backgroundColor: '#3797EF',
    },
  });

export default memo(Chat);
