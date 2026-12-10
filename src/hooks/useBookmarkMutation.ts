import { bookmarkApi } from '~/api';
import { useTargetToggleMutation } from './useTargetToggleMutation';

const INVALIDATE_KEYS = [['bookmarks'], ['userProfile']];

export const useBookmarkMutation = () => {
  const { create, remove } = useTargetToggleMutation(
    {
      flagKey: 'isBookmarked',
      countKey: 'bookmarkCount',
      invalidateKeys: INVALIDATE_KEYS,
      showServerMessage: true,
    },
    { create: bookmarkApi.createBookmark, delete: bookmarkApi.deleteBookmark },
    {
      name: 'bookmark',
      createError: 'feed.mutations.bookmarkError',
      deleteError: 'feed.mutations.unbookmarkError',
    },
  );
  return { createBookmark: create, deleteBookmark: remove };
};
