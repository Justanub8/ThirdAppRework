import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp, useRoute } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { Avatar, BaseText, CustomHeader, SizedBox } from '~/components';
import {
  ArrowToLeft,
  NotificationIcon,
  TextAaIcon,
  SearchLightIcon,
  FolderLightIcon,
  NoteIcon,
  AddUserIcon,
  LockIcon,
  InfoCircleBoldIcon,
  LogoutBoldIcon,
  CrossIcon,
  CameraLightIcon,
  HeartIcon,
} from '~/assets/svgs';
import { Typography } from '~/constants';
import {
  useTheme,
  Theme,
  useConversationMutation,
  useAuthStore,
} from '~/hooks';
import { Navigation, timeAgo } from '~/utils';
import { usePresence } from '~/context';
import { conversationApi } from '~/api/conversationApi';
import { AuthenticatedStackParamList } from '~/navigation/types';
import { IConversationMember, ISharedMedia } from '~/interfaces';
import { InputPopUp } from './components/InputPopUp';
import {
  DetailDivider,
  DetailRow,
  DetailSection,
} from './components/DetailCard';
import { MemberRow } from './components/MemberRow';
import { MediaPreviewStrip } from './components/MediaPreviewStrip';

const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };

type RouteProps = RouteProp<AuthenticatedStackParamList, 'ConversationDetail'>;

const ConversationDetail = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  const route = useRoute<RouteProps>();

  const { id, name: routeName, imageUrl: routeImageUrl } = route.params || {};
  const currentUserId = useAuthStore(state => state.user?.id);

  // Latest few photos/videos for the preview strip under "File phương tiện".
  const { data: recentMedia = [] } = useQuery({
    queryKey: ['conversation-shared', id, 'media', 'preview'],
    queryFn: async () => {
      if (!id) return [];
      const res = await conversationApi.getSharedContent<ISharedMedia>(
        id,
        'media',
        null,
        4,
      );
      return res.data?.data ?? [];
    },
    enabled: !!id,
  });

  const { data: conversationData } = useQuery({
    queryKey: ['conversation', id],
    queryFn: async () => {
      if (!id) return null;
      const res = await conversationApi.getConversationById(id);
      return res.data?.data;
    },
    enabled: !!id,
    staleTime: 30 * 1000,
  });

  const isGroup = Boolean(conversationData?.isGroup);
  const members: IConversationMember[] = conversationData?.members || [];
  const otherMember =
    members.find(m => m.userId !== currentUserId) || members[0];
  const displayName =
    conversationData?.name ||
    conversationData?.nickname ||
    otherMember?.nickname ||
    otherMember?.user?.name ||
    otherMember?.user?.username ||
    routeName;
  const displayAvatar = conversationData?.avatarUrl || routeImageUrl;

  // Presence for every other member (batched into one socket call). The
  // server already applies both users' "show active status" settings.
  const { isUserOnline, getUserLastActive, subscribePresence } = usePresence();
  const memberList = conversationData?.members;
  useEffect(() => {
    memberList?.forEach(m => {
      if (m.userId !== currentUserId) subscribePresence(m.userId);
    });
  }, [memberList, currentUserId, subscribePresence]);

  const otherUserId = isGroup ? undefined : otherMember?.userId;
  const isOtherOnline = isUserOnline(otherUserId);
  const otherLastActive = getUserLastActive(otherUserId);
  const onlineMemberCount = isGroup
    ? members.filter(m => m.userId !== currentUserId && isUserOnline(m.userId))
        .length
    : 0;

  let statusText: string | null;
  if (isGroup) {
    statusText =
      t('conversationDetail.membersCount', { count: members.length }) +
      (onlineMemberCount > 0
        ? t('conversationDetail.membersOnline', { count: onlineMemberCount })
        : '');
  } else if (isOtherOnline) {
    statusText = t('conversationDetail.active');
  } else if (otherLastActive) {
    statusText = t('conversationDetail.lastActive', {
      time: timeAgo(otherLastActive, t('common.time.justNowLower')),
    });
  } else {
    statusText = null;
  }

  const { updateGroup } = useConversationMutation();
  const [isRenameModalVisible, setIsRenameModalVisible] = useState(false);

  const handleChangeGroupName = async (newName: string) => {
    if (!id) {
      return;
    }
    const trimmed = newName.trim();
    if (!trimmed) {
      return;
    }
    await updateGroup.mutateAsync({
      id,
      data: { name: trimmed },
    });
  };

  const handleOpenTheme = () => {
    // TODO: Mở bảng chọn chủ đề màu sắc / biểu tượng cảm xúc
    Alert.alert(
      t('conversationDetail.themeAlertTitle'),
      t('conversationDetail.themeAlertBody'),
    );
  };

  const handleSearchConversation = () => {
    // TODO: Mở thanh tìm kiếm tin nhắn trong đoạn chat
    Alert.alert(
      t('conversationDetail.searchAlertTitle'),
      t('conversationDetail.searchAlertBody'),
    );
  };

  const handleViewPinnedMessages = () => {
    if (id) {
      Navigation.goToConversationPinned(id);
    }
  };

  const handleAddMembers = () => {
    // TODO: Mở màn hình/sheet chọn thêm thành viên vào nhóm
    Alert.alert(
      t('conversationDetail.addMembersTitle'),
      t('conversationDetail.addMembersBody'),
    );
  };

  const handleMemberAction = (member: IConversationMember) => {
    // TODO: Mở ActionSheet/Popup phân quyền hoặc xoá thành viên
    Alert.alert(
      t('conversationDetail.memberOptions', {
        name: member.user?.name || member.user?.username || t('common.member'),
      }),
      t('conversationDetail.currentRole', {
        role:
          member.role === 'OWNER'
            ? t('conversationDetail.roleOwner')
            : member.role === 'ADMIN'
            ? t('conversationDetail.roleAdmin')
            : t('conversationDetail.roleMember'),
      }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('conversationDetail.viewProfile'),
          onPress: () =>
            member.userId && Navigation.goToUserProfile(member.userId),
        },
        { text: t('conversationDetail.changeRole'), onPress: () => {} },
        { text: t('conversationDetail.setNickname'), onPress: () => {} },
        {
          text: t('conversationDetail.removeFromGroup'),
          style: 'destructive',
          onPress: () => {},
        },
      ],
    );
  };

  const handleViewMedia = () => {
    if (id) Navigation.goToConversationMedia(id);
  };

  const handleLeaveConversation = () => {
    Alert.alert(
      t('conversationDetail.leaveTitle'),
      t('conversationDetail.leaveBody'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('conversationDetail.leaveConfirm'),
          style: 'destructive',
          onPress: () => Navigation.goBack(),
        },
      ],
    );
  };

  const handleDeleteConversation = () => {
    // TODO: Xóa đoạn chat
    Alert.alert(
      t('conversationDetail.deleteTitle'),
      t('conversationDetail.deleteBody'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => Navigation.goBack(),
        },
      ],
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <CustomHeader
        title={t('conversationDetail.title')}
        LeftComponent={
          <TouchableOpacity
            onPress={() => Navigation.goBack()}
            hitSlop={HIT_SLOP}
          >
            <ArrowToLeft width={28} height={28} color={theme.text} />
          </TouchableOpacity>
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <SizedBox height={16} />

        <View style={styles.topProfileSection}>
          <View style={styles.avatarContainer}>
            <Avatar
              url={displayAvatar}
              size={96}
              disabled
              isOnline={isOtherOnline}
            />
          </View>

          <SizedBox height={12} />
          {isGroup ? (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setIsRenameModalVisible(true)}
            >
              <BaseText
                typography={Typography.bodyBold.xLarge}
                numberOfLines={1}
              >
                {displayName}
              </BaseText>
            </TouchableOpacity>
          ) : (
            <BaseText typography={Typography.bodyBold.xLarge} numberOfLines={1}>
              {displayName}
            </BaseText>
          )}

          {statusText ? (
            <>
              <SizedBox height={4} />
              <BaseText
                typography={Typography.bodyRegular.medium}
                color={
                  !isGroup && isOtherOnline
                    ? theme.activeGreen
                    : theme.placeholder
                }
              >
                {statusText}
              </BaseText>
            </>
          ) : null}
        </View>

        <SizedBox height={24} />

        <DetailSection title={t('conversationDetail.customize')}>
          <DetailRow
            icon={<HeartIcon width={20} height={20} color={theme.text} />}
            label={t('conversationDetail.theme')}
            chevron
            onPress={handleOpenTheme}
          />
          <DetailDivider />
          <DetailRow
            icon={<TextAaIcon width={20} height={20} color={theme.text} />}
            label={t('conversationDetail.nickname')}
            chevron
            onPress={() => Navigation.goToConversationNickname(id)}
          />
          {isGroup && (
            <>
              <DetailDivider />
              <DetailRow
                icon={
                  <CameraLightIcon width={20} height={20} color={theme.text} />
                }
                label={t('conversationDetail.renameGroup')}
                chevron
                onPress={() => setIsRenameModalVisible(true)}
              />
            </>
          )}
          <DetailDivider />
          <DetailRow
            icon={<SearchLightIcon width={20} height={20} color={theme.text} />}
            label={t('conversationDetail.search')}
            chevron
            onPress={handleSearchConversation}
          />
          <DetailDivider />
          <DetailRow
            icon={<NoteIcon width={20} height={20} color={theme.text} />}
            label={t('conversationDetail.pinned')}
            chevron
            onPress={handleViewPinnedMessages}
          />
          <DetailDivider />
          <DetailRow
            icon={
              <NotificationIcon width={20} height={20} color={theme.text} />
            }
            label={t('conversationDetail.mute')}
            right={
              <Switch trackColor={{ false: theme.border, true: theme.blue }} />
            }
          />
        </DetailSection>

        <SizedBox height={24} />

        {isGroup && (
          <>
            <DetailSection
              title={t('conversationDetail.membersTitle', {
                count: members.length,
              })}
              headerRight={
                <TouchableOpacity
                  style={styles.addMemberBtn}
                  activeOpacity={0.7}
                  onPress={handleAddMembers}
                  hitSlop={HIT_SLOP}
                >
                  <AddUserIcon width={16} height={16} color={theme.blue} />
                  <BaseText
                    color={theme.blue}
                    typography={Typography.bodyBold.small}
                  >
                    {t('conversationDetail.addPeople')}
                  </BaseText>
                </TouchableOpacity>
              }
            >
              {members.map((member, index) => (
                <React.Fragment key={member.id || member.userId || index}>
                  <MemberRow
                    member={member}
                    isOnline={
                      member.userId !== currentUserId &&
                      isUserOnline(member.userId)
                    }
                    onPress={handleMemberAction}
                  />
                  {index < members.length - 1 && <DetailDivider />}
                </React.Fragment>
              ))}
            </DetailSection>
            <SizedBox height={24} />
          </>
        )}

        <DetailSection title={t('conversationDetail.filesAndStorage')}>
          <DetailRow
            icon={<FolderLightIcon width={20} height={20} color={theme.text} />}
            label={t('conversationDetail.mediaFilesLinks')}
            chevron
            onPress={handleViewMedia}
          />
          <MediaPreviewStrip media={recentMedia} />
        </DetailSection>

        <SizedBox height={24} />

        <DetailSection title={t('conversationDetail.privacyAndSupport')}>
          <DetailRow
            icon={<LockIcon width={20} height={20} color={theme.text} />}
            label={t('conversationDetail.endToEnd')}
            chevron
          />
          <DetailDivider />
          <DetailRow
            icon={
              <InfoCircleBoldIcon width={20} height={20} color={theme.text} />
            }
            label={t('conversationDetail.reportProblem')}
            chevron
          />
          {isGroup && (
            <>
              <DetailDivider />
              <DetailRow
                icon={
                  <LogoutBoldIcon width={20} height={20} color={theme.red} />
                }
                label={t('conversationDetail.leave')}
                color={theme.red}
                onPress={handleLeaveConversation}
              />
            </>
          )}
          <DetailDivider />
          <DetailRow
            icon={<CrossIcon width={20} height={20} color={theme.red} />}
            label={t('conversationDetail.deleteConversation')}
            color={theme.red}
            onPress={handleDeleteConversation}
          />
        </DetailSection>

        <SizedBox height={40} />
      </ScrollView>

      {isGroup && (
        <InputPopUp
          visible={isRenameModalVisible}
          onClose={() => setIsRenameModalVisible(false)}
          title={t('conversationDetail.renameTitle')}
          description={t('conversationDetail.renameDescription')}
          placeholder={t('conversationDetail.renamePlaceholder')}
          initialValue={displayName}
          confirmText={t('common.save')}
          cancelText={t('common.cancel')}
          isLoading={updateGroup.isPending}
          onConfirm={handleChangeGroupName}
        />
      )}
    </SafeAreaView>
  );
};

const getStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      paddingBottom: 40,
    },
    topProfileSection: {
      alignItems: 'center',
      paddingHorizontal: 20,
    },
    avatarContainer: {
      position: 'relative',
    },
    addMemberBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
  });

export default ConversationDetail;
