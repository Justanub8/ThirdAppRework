import { likeApi } from '~/api';
import { useTargetToggleMutation } from './useTargetToggleMutation';

export const useLikeMutation = () => {
  const { create, remove } = useTargetToggleMutation(
    { flagKey: 'isLiked', countKey: 'likeCount' },
    { create: likeApi.createLike, delete: likeApi.deleteLike },
    {
      name: 'like',
      createError: 'feed.mutations.likeError',
      deleteError: 'feed.mutations.unlikeError',
    },
  );
  return { createLike: create, deleteLike: remove };
};
