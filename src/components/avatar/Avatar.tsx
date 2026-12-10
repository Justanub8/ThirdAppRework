import * as React from 'react';
import {
  StyleSheet,
  View,
  TouchableOpacity,
  StyleProp,
  ViewStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { FastImage, BaseText } from '~/components/rn-components';
import { images } from '~/assets/images';
import { Navigation } from '~/utils';
import { useTheme, useAuthStore } from '~/hooks';

export interface AvatarProps {
  url?: string | null;
  hasActiveStory?: boolean;
  isSeenStory?: boolean;
  isOnline?: boolean;
  id?: string;
  size: number;
  username?: string;
  disabled?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  storyUserIds?: string[];
  showUsername?: boolean;
  showStoryStatus?: boolean;
  showStory?: boolean;
  onlyAvatar?: boolean;
  onlyImage?: boolean;
}

const STORY_GRADIENT_COLORS = [
  '#FFDC80',
  '#FCAF45',
  '#F77737',
  '#F56040',
  '#ff022e',
  '#E1306C',
  '#e300c8',
  '#833AB4',
];

const SEEN_STORY_COLORS = ['#8E8E93', '#C7C7CC'];

const AvatarComponent: React.FC<AvatarProps> = ({
  url,
  hasActiveStory = false,
  isSeenStory = false,
  isOnline = false,
  id = '',
  size = 40,
  username,
  disabled = false,
  onPress,
  style,
  storyUserIds,
  showUsername = true,
  showStoryStatus = true,
  showStory = true,
  onlyAvatar = false,
  onlyImage = false,
}) => {
  const { theme } = useTheme();
  const currentUserId = useAuthStore(state => state.user?.id);

  const isOnlyAvatar = onlyAvatar || onlyImage;
  const isStoryEnabled =
    showStoryStatus !== undefined ? showStoryStatus : showStory;
  const shouldShowStory = !isOnlyAvatar && isStoryEnabled && hasActiveStory;
  const shouldShowUsername = !isOnlyAvatar && showUsername && Boolean(username);
  const shouldShowOnline = !isOnlyAvatar && isOnline;

  const imageSource = React.useMemo(() => {
    if (!url) return images.avater_random;
    if (typeof url === 'string') return { uri: url };
    return url;
  }, [url]);

  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }
    if (!id) return;
    if (shouldShowStory) {
      if (currentUserId && id === currentUserId) {
        Navigation.goToMyActiveStory();
      } else {
        Navigation.goToStory(id, storyUserIds);
      }
      return;
    }
    if (currentUserId && id === currentUserId) {
      Navigation.goToProfile();
      return;
    }
    Navigation.goToUserProfile(id);
  };

  const gapWidth = Math.max(2, Math.round(size * 0.04));
  const innerSize = size - gapWidth * 2;

  const renderAvatarImage = () => {
    if (shouldShowStory) {
      const gradientColors = isSeenStory
        ? SEEN_STORY_COLORS
        : STORY_GRADIENT_COLORS;
      return (
        <LinearGradient
          style={[
            {
              width: size,
              height: size,
              borderRadius: size / 2,
            },
            styles.centerContent,
          ]}
          colors={gradientColors}
          start={{ x: 0.0, y: 1.0 }}
          end={{ x: 1.0, y: 0.0 }}
        >
          <View
            style={[
              {
                width: innerSize,
                height: innerSize,
                borderRadius: innerSize / 2,
                borderWidth: gapWidth,
                borderColor: theme.background,
                backgroundColor: theme.background,
              },
              styles.overflowHidden,
            ]}
          >
            <FastImage
              source={imageSource}
              resizeMode="cover"
              style={styles.fullSizeCircle}
            />
          </View>
        </LinearGradient>
      );
    }

    return (
      <View
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: theme.darkSurface || '#2a2a2a',
          },
          styles.overflowHidden,
        ]}
      >
        <FastImage
          source={imageSource}
          resizeMode="cover"
          style={[{ borderRadius: size / 2 }, styles.fullSize]}
        />
      </View>
    );
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={disabled || !id}
      style={[styles.container, style]}
    >
      <View style={styles.imageWrapper}>
        {renderAvatarImage()}
        {shouldShowOnline ? (
          <View
            style={[
              styles.onlineBadge,
              {
                width: Math.max(10, Math.round(size * 0.28)),
                height: Math.max(10, Math.round(size * 0.28)),
                borderRadius: Math.max(10, Math.round(size * 0.28)) / 2,
                borderColor: theme.background,
                borderWidth: Math.max(1.5, Math.round(size * 0.05)),
              },
            ]}
          />
        ) : null}
      </View>

      {shouldShowUsername ? (
        <BaseText
          style={[styles.username, { color: theme.text, maxWidth: size + 28 }]}
          numberOfLines={1}
        >
          {username}
        </BaseText>
      ) : null}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  overflowHidden: {
    overflow: 'hidden',
  },
  fullSize: {
    width: '100%',
    height: '100%',
  },
  imageWrapper: {
    position: 'relative',
  },
  fullSizeCircle: {
    width: '100%',
    height: '100%',
    borderRadius: 9999,
  },
  username: {
    marginTop: 4,
    fontSize: 12,
    textAlign: 'center',
  },
  onlineBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#4CAF50',
    zIndex: 10,
  },
});

const Avatar = React.memo(AvatarComponent);

export default Avatar;
