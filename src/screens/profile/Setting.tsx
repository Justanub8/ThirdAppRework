import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CustomHeader } from '~/components/headers';
import { LeftArrow } from '~/assets/svgs';
import { Theme, useAuthStore, useLanguage, useTheme } from '~/hooks';
import { BaseText } from '~/components/rn-components';
import { userApi } from '~/api';
import { Typography } from '~/constants';
import { Navigation } from '~/utils';
import { logoutUser } from '~/services/authService';

const Setting = () => {
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();
  const { theme, mode, setMode } = useTheme();
  const styles = React.useMemo(() => getStyles(theme), [theme]);
  const currentUser = useAuthStore(state => state.user);
  const updateUser = useAuthStore(state => state.updateUser);

  const handleToggleTheme = () => {
    setMode(mode === 'dark' ? 'light' : 'dark');
  };

  const handleToggleActiveStatus = async () => {
    try {
      const nextStatus = currentUser?.showActiveStatus === false ? true : false;
      const res = await userApi.updateProfile({ showActiveStatus: nextStatus });
      if (res.data?.user) {
        updateUser(res.data.user);
      }
    } catch (err) {
      console.error(t('settings.activeStatusError'), err);
    }
  };

  const handleTogglePrivate = async () => {
    try {
      const nextStatus = !currentUser?.isPrivate;
      const res = await userApi.updateProfile({ isPrivate: nextStatus });
      if (res.data?.user) {
        updateUser(res.data.user);
      }
    } catch (err) {
      console.error(t('settings.privateError'), err);
    }
  };

  const handleToggleLanguage = () => {
    setLanguage(language === 'vi' ? 'en' : 'vi');
  };

  const hitSlop8 = { top: 8, bottom: 8, left: 8, right: 8 };

  return (
    <SafeAreaView style={styles.container}>
      <CustomHeader
        title={t('settings.title')}
        LeftComponent={
          <TouchableOpacity
            onPress={() => Navigation.goBack()}
            hitSlop={hitSlop8}
          >
            <LeftArrow height={24} width={24} />
          </TouchableOpacity>
        }
      />
      <View style={styles.settingContainer}>
        <TouchableOpacity style={styles.settingRow} onPress={handleToggleTheme}>
          <BaseText color={theme.text} typography={Typography.bodyBold.medium}>
            {t('settings.darkMode')}
          </BaseText>
          <BaseText
            color={theme.placeholder}
            typography={Typography.bodyRegular.medium}
          >
            {mode === 'dark'
              ? t('settings.themeDark')
              : t('settings.themeLight')}
          </BaseText>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingRow}
          onPress={handleToggleActiveStatus}
        >
          <BaseText color={theme.text} typography={Typography.bodyBold.medium}>
            {t('settings.activeStatus')}
          </BaseText>
          <BaseText
            color={theme.placeholder}
            typography={Typography.bodyRegular.medium}
          >
            {currentUser?.showActiveStatus !== false
              ? t('common.on')
              : t('common.off')}
          </BaseText>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingRow}
          onPress={handleTogglePrivate}
        >
          <BaseText color={theme.text} typography={Typography.bodyBold.medium}>
            {t('settings.privateAccount')}
          </BaseText>
          <BaseText
            color={theme.placeholder}
            typography={Typography.bodyRegular.medium}
          >
            {currentUser?.isPrivate ? t('common.on') : t('common.off')}
          </BaseText>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingRow}
          onPress={handleToggleLanguage}
        >
          <BaseText color={theme.text} typography={Typography.bodyBold.medium}>
            {t('settings.language')}
          </BaseText>
          <BaseText
            color={theme.placeholder}
            typography={Typography.bodyRegular.medium}
          >
            {language === 'vi'
              ? t('settings.languageVi')
              : t('settings.languageEn')}
          </BaseText>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingRow}
          onPress={() => {
            Alert.alert(t('settings.logout'), t('settings.logoutConfirm'), [
              { text: t('common.cancel'), style: 'cancel' },
              {
                text: t('settings.logout'),
                style: 'destructive',
                onPress: () => logoutUser(),
              },
            ]);
          }}
        >
          <BaseText color={theme.red} typography={Typography.bodyBold.medium}>
            {t('settings.logout')}
          </BaseText>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const getStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      backgroundColor: theme.background,
      flex: 1,
    },
    settingContainer: {
      flexDirection: 'column',
      paddingHorizontal: 16,
      paddingTop: 12,
    },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 16,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
    },
  });

export default Setting;
