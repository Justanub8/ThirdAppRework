import { t } from '~/locales/i18n';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { Alert } from 'react-native';
import { conversationApi } from '~/api';
import { IConversation } from '~/interfaces';

export const useConversationMutation = () => {
  const queryClient = useQueryClient();
  const createConversation = useMutation({
    mutationFn: (targetId: string) => {
      if (!targetId) {
        throw new Error('Missing conversation params');
      }
      return conversationApi.createConversation(targetId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
    onError: () => {
      Alert.alert(t('messaging.mutation.createConversationFailed'));
    },
  });
  const createGroupConversation = useMutation({
    mutationFn: (participantIds: string[]) => {
      if (!participantIds || participantIds.length < 2) {
        throw new Error(t('messaging.mutation.groupNeedsMembers'));
      }
      return conversationApi.createGroupConversation(participantIds);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['conversation'] });
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        t('messaging.mutation.createGroupFailed');
      Alert.alert(t('common.error'), message);
    },
  });

  const updateGroup = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: { name?: string; avatarUrl?: string };
    }) => {
      if (!id) {
        throw new Error(t('messaging.mutation.missingConversationId'));
      }
      return conversationApi.updateGroup(id, data);
    },
    onSuccess: (res, variables) => {
      const updatedData = res?.data?.data;
      if (updatedData) {
        queryClient.setQueryData(
          ['conversation', variables.id],
          (old: any) => ({
            ...old,
            ...updatedData,
          }),
        );
      }
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({
        queryKey: ['conversation', variables.id],
      });
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        t('messaging.mutation.updateGroupFailed');
      Alert.alert(t('common.error'), message);
    },
  });

  const updateMemberNickname = useMutation({
    mutationFn: ({
      conversationId,
      targetUserId,
      nickname,
    }: {
      conversationId: string;
      targetUserId: string;
      nickname?: string;
    }) => {
      if (!conversationId || !targetUserId) {
        throw new Error(t('messaging.mutation.missingNicknameParams'));
      }
      return conversationApi.updateMemberNickname(
        conversationId,
        targetUserId,
        nickname,
      );
    },
    onSuccess: (res, variables) => {
      const updatedMember = res?.data?.data;
      if (updatedMember) {
        queryClient.setQueryData(
          ['conversation', variables.conversationId],
          (old: any) => {
            if (!old) return old;
            const updatedMembers = (old.members || []).map((m: any) =>
              m.userId === variables.targetUserId
                ? { ...m, ...updatedMember }
                : m,
            );
            return {
              ...old,
              ...(!old.isGroup && { nickname: updatedMember.nickname || null }),
              members: updatedMembers,
            };
          },
        );
      }
      queryClient.invalidateQueries({
        queryKey: ['conversation', variables.conversationId],
      });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        t('messaging.mutation.updateNicknameFailed');
      Alert.alert(t('common.error'), message);
    },
  });

  const deleteConversation = useMutation({
    mutationFn: (id: string) => {
      if (!id) {
        throw new Error(t('messaging.mutation.missingConversationId'));
      }
      return conversationApi.deleteConversation(id);
    },
    // Drop it from the inbox right away; restore it if the request fails.
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ['conversations'] });
      const previous = queryClient.getQueryData<IConversation[]>([
        'conversations',
      ]);
      queryClient.setQueryData<IConversation[]>(['conversations'], old =>
        old?.filter(conv => conv.id !== id),
      );
      return { previous };
    },
    onError: (error: any, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['conversations'], context.previous);
      }
      const message =
        error?.response?.data?.message ||
        error?.message ||
        t('messaging.mutation.deleteConversationFailed');
      Alert.alert(t('common.error'), message);
    },
    onSuccess: (_res, id) => {
      // Cached details/media still hold the deleted history.
      queryClient.removeQueries({ queryKey: ['conversation', id] });
      queryClient.removeQueries({ queryKey: ['conversation-shared', id] });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  return {
    createConversation,
    deleteConversation,
    createGroupConversation,
    updateGroup,
    updateMemberNickname,
  };
};
