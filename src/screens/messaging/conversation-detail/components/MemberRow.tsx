import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Avatar, BaseText } from '~/components';
import { MoreIcon } from '~/assets/svgs';
import { Typography } from '~/constants';
import { useTheme } from '~/hooks';
import { IConversationMember } from '~/interfaces';

const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };

interface MemberRowProps {
  member: IConversationMember;
  isOnline: boolean;
  onPress: (member: IConversationMember) => void;
}

export const MemberRow = ({ member, isOnline, onPress }: MemberRowProps) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const user = member.user;
  const badge =
    member.role === 'OWNER'
      ? {
          label: t('conversationDetail.roleOwner'),
          bg: theme.blue,
          fg: theme.white,
        }
      : member.role === 'ADMIN'
      ? {
          label: t('conversationDetail.roleAdmin'),
          bg: theme.grey,
          fg: theme.text,
        }
      : null;

  return (
    <TouchableOpacity
      style={styles.row}
      activeOpacity={0.7}
      onPress={() => onPress(member)}
    >
      <Avatar
        url={user?.avatarUrl || user?.imageUrl}
        size={44}
        disabled
        isOnline={isOnline}
      />
      <View style={styles.info}>
        <BaseText typography={Typography.bodyBold.medium} numberOfLines={1}>
          {member.nickname ||
            user?.name ||
            user?.username ||
            t('common.member')}
        </BaseText>
        {Boolean(user?.username) && (
          <BaseText
            typography={Typography.bodyRegular.small}
            color={theme.placeholder}
            numberOfLines={1}
          >
            @{user?.username}
          </BaseText>
        )}
      </View>

      <View style={styles.right}>
        {badge ? (
          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
            <BaseText
              typography={Typography.bodyRegular.xSmall}
              color={badge.fg}
            >
              {badge.label}
            </BaseText>
          </View>
        ) : null}
        <TouchableOpacity
          onPress={() => onPress(member)}
          hitSlop={HIT_SLOP}
          style={styles.moreBtn}
        >
          <MoreIcon width={18} height={18} color={theme.placeholder} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 12,
  },
  info: { flex: 1, justifyContent: 'center' },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  moreBtn: { padding: 4 },
});
