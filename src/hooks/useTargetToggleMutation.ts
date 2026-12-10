import { QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert } from 'react-native';
import {
  getTargetQueryKeys,
  updateFeedEntityInCache,
  rollbackOptimisticUpdates,
} from '~/utils';
import { t } from '~/locales/i18n';
import type { ParseKeys } from 'i18next';

export type TargetParams = { targetId: string; targetType: string };

interface TargetToggleConfig {
  /** Item flag flipped optimistically, e.g. `isLiked`. */
  flagKey: string;
  /** Item counter adjusted with the flag, e.g. `likeCount`. */
  countKey: string;
  /** Extra query keys to refetch once the request settles. */
  invalidateKeys?: QueryKey[];
  /** Include the server's error message in the alert. */
  showServerMessage?: boolean;
}

/**
 * A create/delete pair for a "toggle on a target" action (like, repost,
 * bookmark): optimistic update of every cached feed, rollback and alert on
 * error, refetch on settle.
 */
export const useTargetToggleMutation = (
  config: TargetToggleConfig,
  actions: {
    create: (params: TargetParams) => Promise<unknown>;
    delete: (params: TargetParams) => Promise<unknown>;
  },
  labels: {
    name: string;
    /** Translation keys, resolved at error time so language switches apply. */
    createError: ParseKeys;
    deleteError: ParseKeys;
  },
) => {
  const queryClient = useQueryClient();
  const { flagKey, countKey, invalidateKeys = [], showServerMessage } = config;

  const updateCache = (params: TargetParams, value: boolean) =>
    updateFeedEntityInCache(
      queryClient,
      getTargetQueryKeys(params.targetType),
      item => {
        if (item.id !== params.targetId) return item;
        const count = item[countKey] || 0;
        return {
          ...item,
          [flagKey]: value,
          [countKey]: value ? count + 1 : Math.max(0, count - 1),
        };
      },
    );

  const useToggleAction = (
    action: 'create' | 'delete',
    value: boolean,
    errorKey: ParseKeys,
  ) =>
    useMutation({
      mutationFn: (params: TargetParams) => {
        if (!params.targetId || !params.targetType) {
          throw new Error(`Missing ${action} ${labels.name} params`);
        }
        return actions[action](params);
      },
      onMutate: async params => {
        const previousDataMap = await updateCache(params, value);
        return { previousDataMap, targetType: params.targetType };
      },
      onError: (error: any, _variables, context) => {
        const errorTitle = t(errorKey);
        if (context?.previousDataMap) {
          rollbackOptimisticUpdates(queryClient, context.previousDataMap);
        }
        if (showServerMessage) {
          const msg =
            error?.response?.data?.message || error?.message || errorTitle;
          Alert.alert(errorTitle, msg);
        } else {
          Alert.alert(errorTitle);
        }
      },
      onSettled: (_data, _error, variables) => {
        if (variables?.targetType) {
          getTargetQueryKeys(variables.targetType).forEach(key =>
            queryClient.invalidateQueries({ queryKey: key }),
          );
        }
        invalidateKeys.forEach(queryKey =>
          queryClient.invalidateQueries({ queryKey }),
        );
      },
    });

  return {
    create: useToggleAction('create', true, labels.createError),
    remove: useToggleAction('delete', false, labels.deleteError),
  };
};
