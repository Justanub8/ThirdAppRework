import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import React, { useState } from 'react';
import { CustomHeader } from '~/components/headers';
import { DismissKeyboardView } from '~/components/inputs';
import { CameraLightIcon, LeftArrow } from '~/assets/svgs';
import { BaseText, BaseTextInput } from '~/components/rn-components';
import { Avatar } from '~/components/avatar';
import { Typography } from '~/constants';
import { Navigation } from '~/utils';
import { useQuery } from '@tanstack/react-query';
import { userApi } from '~/api';
import { IProfileUser } from '~/interfaces';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useConversationMutation,
  useMessageMutation,
  useTheme,
  Theme,
} from '~/hooks';
import { SizedBox } from '~/components/separate-components';

const NewMessage = () => {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const styles = React.useMemo(() => getStyles(theme), [theme]);
  const [isFront, setIsFront] = useState(false);
  const [isTexting, setIsTexting] = useState(false);
  const [messageContent, setMessageContent] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentContact, setCurrentContact] = useState<IProfileUser>();
  const [conversationId, setConversationId] = useState('');
  const [isSending, setIsSending] = useState(false);
  const { createConversation } = useConversationMutation();
  const { createMessage } = useMessageMutation();

  const { data: usersData } = useQuery({
    queryKey: ['suggestedUsers'],
    queryFn: async () => {
      const res = await userApi.getAllUsers(1, 20);
      return res.data?.users || res.data?.data || [];
    },
  });

  const handleSend = async () => {
    const content = messageContent.trim();
    const contactId = currentContact?.id;
    if (!content || !contactId || isSending) return;

    setIsSending(true);
    try {
      let activeConvId = conversationId;
      if (!activeConvId) {
        const res = await createConversation.mutateAsync(contactId);
        activeConvId = res.data?.data?.id || '';
        if (!activeConvId) {
          console.log('Lỗi: Không thể tìm/tạo cuộc trò chuyện');
          setIsSending(false);
          return;
        }
        setConversationId(activeConvId);
      }

      await createMessage.mutateAsync({
        conversationId: activeConvId,
        content,
      });
      setMessageContent('');
      const contactName = currentContact?.username || currentContact?.name;
      const contactAvatar =
        currentContact?.avatarUrl || currentContact?.imageUrl;
      Navigation.goToConversation(activeConvId, contactName, contactAvatar);
    } catch (error) {
      console.log('Lỗi khi gửi tin nhắn', error);
    } finally {
      setIsSending(false);
    }
  };

  const users = (usersData || []).filter(u => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (u.username && u.username.toLowerCase().includes(q)) ||
      (u.name && u.name.toLowerCase().includes(q))
    );
  });

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
      <CustomHeader
        title={t('messaging.newMessage.title')}
        LeftComponent={
          <LeftArrow
            height={24}
            width={24}
            onPress={() => {
              if (isFront) {
                setIsFront(false);
                setCurrentContact(undefined);
                setMessageContent('');
                setConversationId('');
              } else {
                Navigation.pop();
              }
            }}
          />
        }
      />
      <DismissKeyboardView style={styles.keyboardAvoid}>
        <KeyboardAvoidingView
          style={styles.keyboardAvoid}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.inputContainer}>
            <BaseText typography={Typography.bodyMedium.large}>
              {t('messaging.newMessage.to')}
            </BaseText>
            <BaseTextInput
              style={styles.toWhomInput}
              placeholder={t('messaging.newMessage.searchPlaceholder')}
              typography={Typography.bodyMedium.large}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          <View style={styles.container}>
            <View style={[styles.card, styles.cardBack]}>
              <ScrollView
                contentContainerStyle={styles.scrollListContent}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
              >
                <View style={styles.sectionPadding}>
                  <BaseText
                    typography={Typography.bodyBold.large}
                    onPress={() => {
                      Navigation.goToNewGroupMessage();
                    }}
                  >
                    {t('messaging.newMessage.groupChat')}
                  </BaseText>
                  <SizedBox height={24} />
                  <BaseText typography={Typography.bodyBold.large}>
                    {t('messaging.newMessage.suggestions')}
                  </BaseText>
                </View>

                <View style={styles.contactList}>
                  {users.map(item => {
                    const itemAvatar = item.avatarUrl || item.imageUrl;
                    const itemKey = item.id;
                    return (
                      <TouchableOpacity
                        key={itemKey}
                        style={styles.contactContainer}
                        onPress={() => {
                          setIsFront(true);
                          setCurrentContact(item);
                          setConversationId('');
                        }}
                      >
                        <Avatar url={itemAvatar} size={48} disabled />
                        <View>
                          <BaseText typography={Typography.bodySemiBold.medium}>
                            {item.username}
                          </BaseText>
                          {item.name && (
                            <BaseText
                              typography={Typography.bodyRegular.small}
                              color={theme.subtext}
                            >
                              {item.name}
                            </BaseText>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
            <View
              style={[
                styles.card,
                isFront ? styles.cardFrontActive : styles.cardFrontInactive,
              ]}
            >
              <View style={styles.frontContent}>
                <View style={styles.contactProfileInfo}>
                  <Avatar
                    url={currentContact?.avatarUrl || currentContact?.imageUrl}
                    size={80}
                    id={currentContact?.id}
                    disabled
                  />
                  <BaseText typography={Typography.bodyBold.large}>
                    {currentContact?.username}
                  </BaseText>
                  <BaseText>
                    {t('messaging.newMessage.followersAndPosts', {
                      followers: currentContact?.follower || 0,
                      posts: currentContact?.postCount || 0,
                    })}
                  </BaseText>
                  <BaseText>{t('messaging.newMessage.mutualFollow')}</BaseText>
                  <TouchableOpacity
                    onPress={() => {
                      const contactProfileId = currentContact?.id;
                      if (contactProfileId) {
                        Navigation.goToUserProfile(contactProfileId);
                      }
                    }}
                    style={styles.viewProfileButton}
                  >
                    <BaseText style={styles.viewProfileButtonText}>
                      {t('messaging.newMessage.viewProfile')}
                    </BaseText>
                  </TouchableOpacity>
                </View>
                <View style={styles.messageInput}>
                  {!isTexting && messageContent.trim().length === 0 ? (
                    <TouchableOpacity style={styles.cameraIcon}>
                      <CameraLightIcon height={24} width={24} />
                    </TouchableOpacity>
                  ) : null}
                  <BaseTextInput
                    placeholder={t('messaging.newMessage.messagePlaceholder')}
                    style={styles.messageInputField}
                    value={messageContent}
                    onFocus={() => {
                      setIsTexting(true);
                    }}
                    onBlur={() => setIsTexting(false)}
                    onChangeText={setMessageContent}
                    onSubmitEditing={handleSend}
                    returnKeyType="send"
                  />
                  {messageContent.trim().length > 0 ? (
                    <TouchableOpacity
                      onPress={handleSend}
                      disabled={isSending}
                      style={styles.sendButton}
                    >
                      {isSending ? (
                        <ActivityIndicator
                          size="small"
                          color={theme.primaryBlue}
                        />
                      ) : (
                        <BaseText
                          typography={Typography.bodyBold.medium}
                          color={theme.primaryBlue}
                        >
                          {t('messaging.newMessage.send')}
                        </BaseText>
                      )}
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </DismissKeyboardView>
    </SafeAreaView>
  );
};

const getStyles = (theme: Theme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    keyboardAvoid: {
      flex: 1,
    },
    inputContainer: {
      alignItems: 'center',
      flexDirection: 'row',
      padding: 16,
    },
    toWhomInput: {
      flex: 1,
      marginLeft: 8,
    },
    sectionPadding: {
      padding: 16,
    },
    scrollListContent: {
      paddingBottom: 16,
    },
    contactList: {
      gap: 12,
    },
    contactContainer: {
      flexDirection: 'row',
      gap: 12,
      alignItems: 'center',
      paddingHorizontal: 16,
    },
    container: {
      flex: 1,
      position: 'relative',
      borderWidth: 1,
      borderColor: theme.border,
    },
    card: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: theme.background,
    },
    cardBack: {
      zIndex: 2,
    },
    cardFrontActive: {
      zIndex: 3,
    },
    cardFrontInactive: {
      zIndex: 1,
    },
    frontContent: {
      justifyContent: 'space-between',
      flex: 1,
    },
    contactProfileInfo: {
      alignItems: 'center',
      padding: 16,
      gap: 8,
    },
    viewProfileButton: {
      borderRadius: 8,
      paddingVertical: 8,
      paddingHorizontal: 12,
      backgroundColor: theme.buttonDisabled,
    },
    viewProfileButtonText: {
      color: theme.white,
    },
    messageInput: {
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 9999,
      height: 40,
      backgroundColor: theme.input,
      alignItems: 'center',
      flexDirection: 'row',
      gap: 12,
      marginHorizontal: 16,
      paddingHorizontal: 8,
    },
    messageInputField: {
      flex: 1,
    },
    sendButton: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      justifyContent: 'center',
      alignItems: 'center',
    },
    cameraIcon: {
      backgroundColor: theme.bubbleLavender,
      borderRadius: 9999,
      padding: 4,
    },
  });

export default NewMessage;
