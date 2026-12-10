import {
  View,
  Dimensions,
  StyleSheet,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from 'react-native';
import React, { useMemo, useState } from 'react';
import FastImage from '@d11/react-native-fast-image';
import { images } from '~/assets/images';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TextButton, PrimaryButton } from '~/components/buttons';
import { DismissKeyboardView, PrimaryInput } from '~/components/inputs';
import { SizedBox } from '~/components/separate-components';
import { BaseText } from '~/components/rn-components';
import { FacebookIcon } from '~/assets/svgs';
import { useLogin, useTheme, Theme } from '~/hooks';
import { Navigation } from '~/utils';
import { useTranslation } from 'react-i18next';

const Login = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const mutationLogin = useLogin();
  const onLogin = () => {
    mutationLogin.mutate({ email, password });
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.container}>
      <DismissKeyboardView style={styles.keyboardAvoid}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardAvoid}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            <FastImage
              source={images.logo_transparent}
              resizeMode="contain"
              style={styles.logo}
            />
            <PrimaryInput
              value={email}
              placeholder={t('auth.login.email')}
              onChangeText={setEmail}
              autoCorrect={false}
              autoCapitalize="none"
              keyboardType="email-address"
              returnKeyType="next"
            />
            <SizedBox height={16} />
            <PrimaryInput
              value={password}
              placeholder={t('auth.login.password')}
              onChangeText={setPassword}
              autoCorrect={false}
              autoCapitalize="none"
              secureTextEntry
              returnKeyType="go"
              onSubmitEditing={onLogin}
            />
            <SizedBox height={16} />
            <TextButton
              title={t('auth.login.forgotPassword')}
              color={theme.blue}
              style={styles.alignEnd}
            />
            <SizedBox height={36} />
            <PrimaryButton title={t('auth.login.submit')} onPress={onLogin} />
            <SizedBox height={36} />
            <View style={styles.facebookRow}>
              <FacebookIcon height={20} width={20} color={theme.facebookBlue} />
              <TextButton
                title={t('auth.login.withFacebook')}
                color={theme.blue}
                style={styles.alignCenter}
              />
            </View>
            <SizedBox height={24} />
            <View style={styles.orDividerRow}>
              <SizedBox
                height={1}
                backgroundColor={theme.divider}
                width={'40%'}
              />
              <BaseText color={theme.grey}>{t('auth.login.or')}</BaseText>
              <SizedBox
                height={1}
                backgroundColor={theme.divider}
                width={'40%'}
              />
            </View>
            <SizedBox height={24} />
            <View style={styles.signUpRow}>
              <BaseText color={theme.muted}>
                {t('auth.login.noAccount')}
              </BaseText>
              <TextButton
                title={t('auth.login.signUpLink')}
                color={theme.blue}
                onPress={() => Navigation.goToSignUp()}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </DismissKeyboardView>
    </SafeAreaView>
  );
};

const getStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    keyboardAvoid: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: 24,
      flexGrow: 1,
      justifyContent: 'center',
    },
    logo: {
      alignSelf: 'center',
      width: 200,
      height: 180,
    },
    alignEnd: {
      alignSelf: 'flex-end',
    },
    alignCenter: {
      alignSelf: 'center',
    },
    facebookRow: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'center',
      gap: 8,
    },
    orDividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      width: '100%',
      justifyContent: 'center',
      gap: 16,
    },
    signUpRow: {
      flexDirection: 'row',
      alignSelf: 'center',
      gap: 4,
    },
    background: {
      position: 'absolute',
      bottom: 0,
      width: Dimensions.get('window').width,
      height: Dimensions.get('window').height / 2,
    },
  });

export default Login;
