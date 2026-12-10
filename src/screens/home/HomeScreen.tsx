import {
  View,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  ViewToken,
} from 'react-native';
import * as React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore, useFeedStore } from '~/store';
import { useShallow } from 'zustand/react/shallow';
import { useTheme, Theme } from '~/hooks';
import { CreateIcon, NotificationIcon } from '~/assets/svgs';
import { FastImage } from '~/components/rn-components';
import { images } from '~/assets/images';
import { Avatar } from '~/components/avatar';
import Post from '~/components/post/Post';
import { SizedBox } from '~/components/separate-components';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { postApi } from '~/api/postApi';
import { userApi } from '~/api/userApi';
import { FlashList } from '@shopify/flash-list';
import { Navigation } from '~/utils';
import { useFocusEffect } from '@react-navigation/native';
import { IPost, IProfileUser } from '~/interfaces';
import { useTranslation } from 'react-i18next';

const HomeScreen = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const styles = React.useMemo(() => getStyles(theme), [theme]);
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const onViewableItemsChanged = React.useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems && viewableItems.length > 0) {
        useFeedStore.getState().setActivePostId(viewableItems[0].item.id);
      }
    },
    [],
  );

  const viewabilityConfig = React.useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch: refetchPosts,
  } = useInfiniteQuery({
    queryKey: ['Post'],
    queryFn: async ({ pageParam = 1 }) => {
      const res = await postApi.getAllPosts(pageParam, 10);
      return res.data;
    },
    initialPageParam: 1,
    getNextPageParam: lastPage => {
      if (
        lastPage?.pagination &&
        lastPage.pagination.page < lastPage.pagination.totalPages
      ) {
        return lastPage.pagination.page + 1;
      }
      return undefined;
    },
  });

  const { data: myProfile, refetch: refetchMyProfile } = useQuery({
    queryKey: ['my-profile'],
    queryFn: async () => {
      const res = await userApi.getMyProfile();
      return res.data?.user;
    },
    staleTime: 30 * 1000,
  });

  const { data: followedStories = [], refetch: refetchFollowedStories } =
    useQuery({
      queryKey: ['followedStories'],
      queryFn: async () => {
        const res = await userApi.getFollowedUser(1, 20);
        return res.data?.users || [];
      },
      staleTime: 60 * 1000,
    });

  const currentUser = useAuthStore(
    useShallow(state => ({
      id: state.user?.id,
      avatarUrl: state.user?.avatarUrl,
      imageUrl: state.user?.imageUrl,
      hasActiveStory: state.user?.hasActiveStory,
    })),
  );

  useFocusEffect(
    React.useCallback(() => {
      refetchMyProfile();
      refetchFollowedStories();
    }, [refetchMyProfile, refetchFollowedStories]),
  );

  const profileHasActiveStory = myProfile?.hasActiveStory;
  React.useEffect(() => {
    if (!myProfile) return;
    // Read the latest user at call time so only `hasActiveStory` changes.
    const { user, updateUser } = useAuthStore.getState();
    if (user && user.hasActiveStory !== profileHasActiveStory) {
      updateUser({ ...user, hasActiveStory: profileHasActiveStory });
    }
  }, [myProfile, profileHasActiveStory, currentUser.hasActiveStory]);

  const handleRefresh = React.useCallback(async () => {
    setIsRefreshing(true);
    await Promise.all([
      refetchPosts(),
      refetchMyProfile(),
      refetchFollowedStories(),
    ]);
    setIsRefreshing(false);
  }, [refetchPosts, refetchMyProfile, refetchFollowedStories]);

  const posts = React.useMemo(
    () => data?.pages.flatMap(page => page.data) || [],
    [data?.pages],
  );

  const effectiveUser = myProfile || currentUser;
  const hasActiveStory = Boolean(
    myProfile?.hasActiveStory ?? currentUser.hasActiveStory,
  );
  const isSeenStory = Boolean(myProfile?.isSeenStory);

  const storyUserIds = React.useMemo(
    () => followedStories.map((item: IProfileUser) => item.id || ''),
    [followedStories],
  );

  const renderHeader = React.useCallback(
    () => (
      <View>
        <View style={styles.topHeader}>
          <CreateIcon
            width={36}
            height={36}
            onPress={() => {
              Navigation.goToCameraScreen();
            }}
          />
          <FastImage
            source={images.logo_transparent}
            resizeMode="contain"
            style={styles.logo}
          />
          <NotificationIcon width={32} height={32} onPress={() => {}} />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.storyListContent}
        >
          <Avatar
            url={effectiveUser?.avatarUrl || effectiveUser?.imageUrl}
            username={t('feed.home.yourStory')}
            size={76}
            hasActiveStory={hasActiveStory}
            isSeenStory={isSeenStory}
            id={effectiveUser?.id || currentUser.id || ''}
            onPress={() => {
              if (hasActiveStory) {
                Navigation.goToMyActiveStory();
              } else {
                Navigation.goToCameraScreen();
              }
            }}
          />
          {followedStories.map((u: IProfileUser) => (
            <Avatar
              key={u.id}
              url={u.avatarUrl || u.imageUrl}
              username={u.username}
              size={76}
              hasActiveStory={true}
              isSeenStory={u.isSeenStory}
              id={u.id}
              storyUserIds={storyUserIds}
            />
          ))}
        </ScrollView>
        <SizedBox height={16} />
      </View>
    ),
    [
      effectiveUser,
      t,
      currentUser.id,
      hasActiveStory,
      isSeenStory,
      followedStories,
      storyUserIds,
      styles,
    ],
  );

  const keyExtractor = React.useCallback((item: IPost) => item.id || '', []);

  const onEndReached = React.useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const renderItem = React.useCallback(
    ({ item }: { item: IPost }) => <Post post={item} />,
    [],
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <FlashList
        data={posts}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={renderHeader}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          isFetchingNextPage ? <ActivityIndicator size="small" /> : null
        }
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        refreshing={isRefreshing}
        onRefresh={handleRefresh}
      />
    </SafeAreaView>
  );
};

const getStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    topHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 8,
      borderWidth: 1,
      borderColor: theme.border,
    },
    logo: {
      width: 120,
      height: 60,
    },
    contentContainer: {
      flex: 1,
      padding: 36,
      alignItems: 'center',
    },
    avatarContainer: {
      height: 40,
      width: 40,
      borderRadius: 9999,
      justifyContent: 'center',
      alignItems: 'center',
    },
    headerModal: {
      borderBottomColor: theme.divider,
      borderBottomWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    storyListContent: {
      paddingHorizontal: 12,
      paddingTop: 8,
      gap: 16,
    },
    footerComponent: {
      borderWidth: 1,
      borderColor: theme.border,
      height: 48,
    },
  });

export default HomeScreen;
