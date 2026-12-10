import { useMutation } from '@tanstack/react-query';
import { Alert } from 'react-native';
import { authApi } from '~/api';
import { ILoginPayLoad, ISignUpPayload } from '~/interfaces';
import { useAuthStore } from '~/hooks/useAuthStore';
import { t } from '~/locales/i18n';

export const useAuthMutation = () => {
  const saveUser = useAuthStore(s => s.saveUser);

  const signUp = useMutation({
    mutationFn: (payload: ISignUpPayload) => {
      if (!payload.email || !payload.password || !payload.username) {
        throw new Error(t('auth.errors.signUpMissingFields'));
      }
      return authApi.signUp(payload);
    },
    onSuccess: res => {
      const data = res.data;
      if (data && data.accessToken) {
        saveUser({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken || null,
          user: data.user || null,
        });
      }
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        t('auth.errors.signUpFailed');
      Alert.alert(t('auth.errors.signUpTitle'), msg);
    },
  });

  const login = useMutation({
    mutationFn: (payload: ILoginPayLoad) => {
      if (!payload.email || !payload.password) {
        throw new Error(t('auth.errors.loginMissingFields'));
      }
      return authApi.login(payload);
    },
    onSuccess: res => {
      const data = res.data;
      if (data && data.accessToken) {
        saveUser({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken || null,
          user: data.user || null,
        });
      }
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        t('auth.errors.loginFailed');
      Alert.alert(t('auth.errors.loginTitle'), msg);
    },
  });

  return { signUp, login };
};
