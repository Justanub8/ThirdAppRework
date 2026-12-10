import { View, Text } from 'react-native';
import React, { useEffect, useMemo } from 'react';
import { AuthenticatedStackParamList } from '~/navigation/types';
import { RouteProp, useRoute } from '@react-navigation/native';
import { mediaApi } from '~/api/mediaApi';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, Theme } from '~/hooks';
import { FlashList } from '@shopify/flash-list';

type RouteProps = RouteProp<AuthenticatedStackParamList, 'ConversationMedia'>;

const ConversationMedias = () => {
  const route = useRoute<RouteProps>();
  const { conversationId } = route.params;
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);

  useEffect(() => {
    const fetchConversationMedia = async () => {
      try {
        const response = await mediaApi.getConversationMedia(conversationId);
        const mediaList = response.data.media;
      } catch (error) {
        console.error('Error fetching conversation media:', error);
      }
    };

    fetchConversationMedia();
  }, []);

  return <SafeAreaView style={styles.container}></SafeAreaView>;
};

const getStyles = (theme: Theme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
});

export default ConversationMedias;
