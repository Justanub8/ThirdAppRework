import { t } from '~/locales/i18n';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { Alert } from 'react-native';
import { reelApi, CreateReelPayload } from '~/api';

export const useReelMutation = () => {
  const queryClient = useQueryClient();

  const createReel = useMutation({
    mutationFn: (payload: CreateReelPayload) => {
      return reelApi.createReel({
        caption: payload.caption || '',
        mediaId: payload.mediaId,
        videoUrl: payload.videoUrl,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['Reels'] });
      queryClient.invalidateQueries({ queryKey: ['reels'] });
      queryClient.invalidateQueries({ queryKey: ['my-profile'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        t('create.reel.mutationError');
      Alert.alert(t('create.reel.mutationError'), msg);
    },
  });

  return { createReel };
};
