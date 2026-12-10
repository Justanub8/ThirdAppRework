import {
  View,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  FlatList,
  ViewToken,
} from 'react-native';
import React, { useRef, useCallback, useMemo } from 'react';
import { useRecyclingState } from '@shopify/flash-list';
import millify from 'millify';
import { Typography } from '~/constants';
import { BaseText, LinkText } from '~/components/rn-components';
import { CommentIcon, MoreIcon, MessageLightIcon } from '~/assets/svgs';
import InteractNum from '~/components/interact/InteractNum';
import { FastImage } from '~/components/rn-components';
import { Avatar } from '~/components/avatar';
import { IPost } from '~/interfaces/post';
import { SheetManager } from 'react-native-actions-sheet';
import LikeButton from '~/components/buttons/LikeButton';
import BookmarkButton from '~/components/buttons/BookmarkButton';
import { IMedia } from '~/interfaces';
import { Navigation } from '~/utils';
import { timeAgo } from '~/utils/timeUtils';
import { useFollowMutation, useTheme, Theme } from '~/hooks';
import { useAuthStore, useFeedStore } from '~/store';
import { RepostButton } from '~/components/buttons';
import PostVideoItem from '~/components/post/components/PostVideoItem';
import { useTranslation } from 'react-i18next';

const ACTION_ICON_SIZE = 26;

interface PostMediaItemProps {
  item: IMedia;
  isPaused: boolean;
  windowWidth: number;
}

const PostMediaItem = React.memo(
  ({ item, isPaused, windowWidth }: PostMediaItemProps) => {
    return (
      <View style={[styles.mediaItem, { width: windowWidth }]}>
        {item.type === 'video' ? (
          <PostVideoItem
            url={item?.url}
            thumbnailUrl={item?.thumbnailUrl}
            isPaused={isPaused}
          />
        ) : (
          <FastImage
            source={{ uri: item?.url }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        )}
      </View>
    );
  },
);

const Post = ({
  post,
  isActive: isActiveProp,
}: {
  post: IPost;
  /** Overrides the home-feed active post when provided. */
  isActive?: boolean;
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const themed = useMemo(() => getThemedStyles(theme), [theme]);
  const postId = post.id || '';
  // FlashList recycles Post components: reset per-post state when the post changes.
  const [expanded, setExpanded] = useRecyclingState(false, [postId]);
  const [activeIndex, setActiveIndex] = useRecyclingState(0, [postId]);
  const [canExpand, setCanExpand] = useRecyclingState(false, [postId]);
  const windowWidth = Dimensions.get('window').width;
  const currentUserId = useAuthStore(state => state.user?.id);
  const postUserId = post.user?.id;
  const isOwnPost = !!currentUserId && currentUserId === postUserId;
  const isFeedActive = useFeedStore(s => s.activePostId === postId);
  const isActive = isActiveProp ?? isFeedActive;
  const isFollowing = !!post.isFollowing;
  const media = post.media || [];
  const hasMultipleMedia = media.length > 1;
  const commentCount = post.commentCount ?? 0;

  const { createFollow, deleteFollow } = useFollowMutation();

  const handleFollowToggle = useCallback(() => {
    if (!postUserId) return;
    if (isFollowing) {
      deleteFollow.mutate(postUserId);
    } else {
      createFollow.mutate(postUserId);
    }
  }, [postUserId, isFollowing, createFollow, deleteFollow]);

  const goToAuthor = useCallback(() => {
    if (!postUserId) return;
    if (isOwnPost) Navigation.goToProfile();
    else Navigation.goToUserProfile(postUserId);
  }, [postUserId, isOwnPost]);

  const openComments = useCallback(() => {
    SheetManager.show('CommentSheet', {
      payload: { targetId: postId, targetType: 'Post' },
    });
  }, [postId]);

  const renderMediaItem = useCallback(
    ({ item, index }: { item: IMedia; index: number }) => {
      return (
        <PostMediaItem
          item={item}
          isPaused={!isActive || index !== activeIndex}
          windowWidth={windowWidth}
        />
      );
    },
    [isActive, activeIndex, windowWidth],
  );

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (
        viewableItems.length > 0 &&
        typeof viewableItems[0].index === 'number'
      ) {
        // Media index doesn't affect the post's height: skip parent re-layout.
        setActiveIndex(viewableItems[0].index, true);
      }
    },
    [setActiveIndex],
  );

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  const mediaKeyExtractor = useCallback(
    (item: IMedia, index: number) => item?.id || `media-${index}`,
    [],
  );

  const getMediaItemLayout = useCallback(
    (_: ArrayLike<IMedia> | null | undefined, index: number) => ({
      length: windowWidth,
      offset: windowWidth * index,
      index,
    }),
    [windowWidth],
  );

  const handleCaptionTextLayout = useCallback(
    (e: { nativeEvent: { lines: unknown[] } }) => {
      if (e.nativeEvent.lines.length > 2) {
        setCanExpand(true);
      }
    },
    [setCanExpand],
  );

  const toggleExpanded = useCallback(
    () => setExpanded(prev => !prev),
    [setExpanded],
  );

  return (
    <View style={styles.postContainer}>
      {/* Header */}
      <View style={styles.postHeader}>
        <View style={styles.authorRow}>
          <Avatar
            url={post.user?.avatarUrl || post.user?.imageUrl}
            size={34}
            id={postUserId}
            hasActiveStory={false}
          />
          <View style={styles.authorText}>
            <BaseText
              typography={Typography.bodySemiBold.medium}
              numberOfLines={1}
              onPress={goToAuthor}
            >
              {post.user?.username || 'Unknown'}
            </BaseText>
            {!isOwnPost && !isFollowing ? (
              <BaseText
                typography={Typography.bodyRegular.small}
                color={theme.textSecondary}
              >
                {t('feed.post.suggested')}
              </BaseText>
            ) : null}
          </View>
        </View>

        <View style={styles.headerRightRow}>
          {!isOwnPost && postUserId && (
            <TouchableOpacity
              style={[
                styles.followButton,
                isFollowing ? themed.followingButton : themed.followButton,
              ]}
              onPress={handleFollowToggle}
              hitSlop={8}
            >
              <BaseText
                typography={Typography.bodySemiBold.small}
                color={isFollowing ? theme.text : theme.white}
              >
                {isFollowing ? t('feed.post.following') : t('feed.post.follow')}
              </BaseText>
            </TouchableOpacity>
          )}
          <MoreIcon width={22} height={22} onPress={() => {}} />
        </View>
      </View>

      {/* Media */}
      <View style={{ width: windowWidth, aspectRatio: 1 }}>
        {hasMultipleMedia ? (
          <FlatList
            key={postId}
            data={media}
            renderItem={renderMediaItem}
            keyExtractor={mediaKeyExtractor}
            getItemLayout={getMediaItemLayout}
            initialNumToRender={1}
            pagingEnabled={true}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            horizontal={true}
            showsHorizontalScrollIndicator={false}
          />
        ) : media.length === 1 ? (
          <PostMediaItem
            item={media[0]}
            isPaused={!isActive}
            windowWidth={windowWidth}
          />
        ) : null}
        {hasMultipleMedia ? (
          <View style={styles.mediaCounter} pointerEvents="none">
            <BaseText
              typography={Typography.bodySemiBold.small}
              color={theme.white}
            >
              {`${activeIndex + 1}/${media.length}`}
            </BaseText>
          </View>
        ) : null}
      </View>
      <View style={styles.postBody}>
        {hasMultipleMedia ? (
          <View style={styles.dots} pointerEvents="none">
            {media.map((m, i) => (
              <View
                key={m?.id || i}
                style={[
                  styles.dot,
                  {
                    backgroundColor:
                      i === activeIndex ? theme.blue : theme.separator,
                  },
                ]}
              />
            ))}
          </View>
        ) : null}
        <View style={styles.actionRow}>
          <View style={styles.actionGroup}>
            <InteractNum
              accessory={
                <LikeButton
                  size={ACTION_ICON_SIZE}
                  id={postId}
                  type="Post"
                  initialLiked={post.isLiked}
                  activeColor={theme.heartRed}
                />
              }
              interactNum={post.likeCount ?? 0}
            />
            <InteractNum
              accessory={
                <CommentIcon
                  width={ACTION_ICON_SIZE}
                  height={ACTION_ICON_SIZE}
                />
              }
              interactNum={commentCount}
              onPress={openComments}
            />
            <InteractNum
              accessory={
                <RepostButton
                  size={ACTION_ICON_SIZE}
                  id={postId}
                  type="Post"
                  initialReposted={post.isReposted}
                />
              }
              interactNum={post.repostCount ?? 0}
            />
            <InteractNum
              accessory={
                <MessageLightIcon
                  width={ACTION_ICON_SIZE}
                  height={ACTION_ICON_SIZE}
                />
              }
              interactNum={post.shareCount ?? 0}
            />
          </View>
          <BookmarkButton
            size={ACTION_ICON_SIZE}
            id={postId}
            type="Post"
            initialBookmarked={post.isBookmarked}
          />
        </View>

        {/* Caption */}
        {post.caption ? (
          <View style={styles.caption}>
            <BaseText
              numberOfLines={expanded ? undefined : 2}
              onTextLayout={handleCaptionTextLayout}
            >
              <BaseText
                typography={Typography.bodySemiBold.medium}
                onPress={goToAuthor}
              >
                {post.user?.username || 'Unknown'}
              </BaseText>
              {'  '}
              <LinkText typography={Typography.bodyRegular.medium}>
                {post.caption}
              </LinkText>
            </BaseText>
            {canExpand ? (
              <TouchableOpacity
                onPress={toggleExpanded}
                style={styles.expandButton}
              >
                <BaseText
                  color={theme.textSecondary}
                  typography={Typography.bodyRegular.medium}
                >
                  {expanded ? t('feed.post.collapse') : t('feed.post.seeMore')}
                </BaseText>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        {commentCount > 0 ? (
          <TouchableOpacity onPress={openComments} style={styles.metaRow}>
            <BaseText
              color={theme.textSecondary}
              typography={Typography.bodyRegular.medium}
            >
              {t('feed.post.viewAllComments', {
                count: millify(commentCount) as any,
              })}
            </BaseText>
          </TouchableOpacity>
        ) : null}

        {post.createdAt ? (
          <BaseText
            color={theme.textSecondary}
            typography={Typography.bodyRegular.small}
            style={styles.metaRow}
          >
            {timeAgo(post.createdAt)}
          </BaseText>
        ) : null}
      </View>
    </View>
  );
};

const getThemedStyles = (theme: Theme) =>
  StyleSheet.create({
    followButton: {
      backgroundColor: theme.blue,
    },
    followingButton: {
      backgroundColor: theme.surface,
    },
  });

const styles = StyleSheet.create({
  postContainer: {
    paddingBottom: 20,
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  authorRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  authorText: {
    flexShrink: 1,
  },
  headerRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  followButton: {
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaItem: {
    aspectRatio: 1,
    backgroundColor: '#000',
  },
  mediaCounter: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  postBody: {
    paddingHorizontal: 12,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  actionGroup: {
    flex: 1,
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
  },
  dots: {
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  caption: {
    marginTop: 2,
  },
  expandButton: {
    marginTop: 2,
  },
  metaRow: {
    marginTop: 6,
  },
});

export default React.memo(Post);
