import { repostApi } from '~/api';
import { useTargetToggleMutation } from './useTargetToggleMutation';

const INVALIDATE_KEYS = [['reposts'], ['userProfile']];

export const useRepostMutation = () => {
  const { create, remove } = useTargetToggleMutation(
    {
      flagKey: 'isReposted',
      countKey: 'repostCount',
      invalidateKeys: INVALIDATE_KEYS,
      showServerMessage: true,
    },
    { create: repostApi.createRepost, delete: repostApi.deleteRepost },
    {
      name: 'repost',
      createError: 'feed.mutations.repostError',
      deleteError: 'feed.mutations.unrepostError',
    },
  );
  return { createRepost: create, deleteRepost: remove };
};
