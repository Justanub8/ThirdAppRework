import {
  View,
  TouchableOpacity,
  Platform,
  ScrollView,
  StyleSheet,
  Dimensions,
  KeyboardAvoidingView,
} from 'react-native';
import React from 'react';
import { Typography } from '~/constants';
import FastImage from '@d11/react-native-fast-image';
import { images } from '~/assets/images';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TextButton } from '~/components/buttons';
import { SizedBox } from '~/components/separate-components';
import { BaseText, BaseTextInput } from '~/components/rn-components';
import { FacebookIcon } from '~/assets/svgs';
import { useAuthMutation, useTheme, Theme } from '~/hooks';
import { DismissKeyboardView } from '~/components/inputs';
import { useTranslation } from 'react-i18next';

const SignUp = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const styles = React.useMemo(() => getStyles(theme), [theme]);
  const [email, setEmail] = React.useState('');
  const [fullname, setFullname] = React.useState('');
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');

  const { signUp } = useAuthMutation();

  const handleSignUp = () => {
    if (!email.trim() || !username.trim() || !password) {
      return;
    }
    signUp.mutate({
      email: email.trim(),
      username: username.trim(),
      password,
      fullname: fullname.trim(),
    });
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
            <View style={styles.facebookRow}>
              <FacebookIcon height={24} width={24} color={theme.facebookBlue} />
              <TextButton
                title={t('auth.signUp.withFacebook')}
                typography={Typography.bodyMedium.large}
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
              <BaseText color={theme.grey}>{t('auth.signUp.or')}</BaseText>
              <SizedBox
                height={1}
                backgroundColor={theme.divider}
                width={'40%'}
              />
            </View>
            <SizedBox height={24} />
            <BaseTextInput
              value={email}
              placeholder={t('auth.signUp.emailOrMobile')}
              onChangeText={setEmail}
              autoCorrect={false}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.inputField}
            />
            <SizedBox height={16} />
            <BaseTextInput
              value={fullname}
              placeholder={t('auth.signUp.fullname')}
              onChangeText={setFullname}
              autoCorrect={false}
              style={styles.inputField}
            />
            <SizedBox height={16} />
            <BaseTextInput
              value={username}
              placeholder={t('auth.signUp.username')}
              onChangeText={setUsername}
              autoCorrect={false}
              autoCapitalize="none"
              style={styles.inputField}
            />
            <SizedBox height={16} />
            <BaseTextInput
              value={password}
              placeholder={t('auth.signUp.password')}
              onChangeText={setPassword}
              secureTextEntry={true}
              autoCorrect={false}
              autoCapitalize="none"
              style={styles.inputField}
              onSubmitEditing={handleSignUp}
            />
            <SizedBox height={16} />
            <TouchableOpacity
              style={[
                styles.signUpButton,
                signUp.isPending && styles.buttonPending,
              ]}
              onPress={handleSignUp}
              disabled={signUp.isPending}
            >
              <BaseText
                typography={Typography.bodyBold.large}
                style={styles.signUpButtonText}
              >
                {signUp.isPending
                  ? t('auth.signUp.submitting')
                  : t('auth.signUp.submit')}
              </BaseText>
            </TouchableOpacity>
            <SizedBox height={48} />
            <View style={styles.termAndPolicyContainer}>
              <BaseText
                color={theme.muted}
                typography={Typography.bodyRegular.medium}
                textAlign="center"
              >
                {t('auth.signUp.agreePrefix')}{' '}
                <BaseText
                  typography={Typography.bodySemiBold.medium}
                  color={theme.darkGrey}
                  onPress={() => {}}
                >
                  {t('auth.signUp.termsAndDataPolicy')}
                </BaseText>
                {` ${t('auth.signUp.and')} `}
                <BaseText
                  typography={Typography.bodySemiBold.medium}
                  color={theme.darkGrey}
                  onPress={() => {}}
                >
                  {t('auth.signUp.cookiesPolicy')}
                </BaseText>
                .
              </BaseText>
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
      paddingHorizontal: 8,
      flexGrow: 1,
      paddingBottom: 24,
    },
    logo: {
      alignSelf: 'center',
      width: 200,
      height: 180,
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
    background: {
      position: 'absolute',
      bottom: 0,
      width: Dimensions.get('window').width,
      height: Dimensions.get('window').height / 2,
    },
    inputField: {
      backgroundColor: theme.input,
      height: 48,
      paddingHorizontal: 8,
      marginHorizontal: 24,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 4,
    },
    facebookButton: {
      paddingHorizontal: 24,
    },
    termAndPolicyContainer: {
      paddingHorizontal: '20%',
      alignItems: 'center',
      justifyContent: 'center',
    },
    signUpButton: {
      backgroundColor: theme.brandBlue,
      height: 40,
      marginHorizontal: 24,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 8,
    },
    buttonPending: {
      opacity: 0.6,
    },
    signUpButtonText: {
      color: theme.white,
    },
  });

export default SignUp;
