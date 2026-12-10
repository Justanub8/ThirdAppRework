import React, { useState, useEffect, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { BaseVideo, BaseText, FastImage } from '~/components/rn-components';
import { Typography } from '~/constants';
import { useTranslation } from 'react-i18next';

interface PostVideoItemProps {
  url?: string;
  thumbnailUrl?: string | null;
  isPaused: boolean;
}

export const PostVideoItem: React.FC<PostVideoItemProps> = ({
  url,
  thumbnailUrl,
  isPaused,
}) => {
  const { t } = useTranslation();
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [url]);

  const posterSource = useMemo(
    () => (thumbnailUrl ? { uri: thumbnailUrl } : undefined),
    [thumbnailUrl],
  );

  if (hasError) {
    return (
      <View style={[StyleSheet.absoluteFill, styles.errorContainer]}>
        <BaseText color="#FFFFFF" typography={Typography.bodyMedium.medium}>
          {t('feed.post.videoUnavailable')}
        </BaseText>
      </View>
    );
  }

  if (isPaused) {
    return posterSource ? (
      <FastImage
        source={posterSource}
        style={StyleSheet.absoluteFill}
        resizeMode="contain"
      />
    ) : null;
  }

  return (
    <BaseVideo
      uri={url}
      posterUri={thumbnailUrl}
      style={StyleSheet.absoluteFill}
      resizeMode="contain"
      repeat={true}
      paused={false}
      onError={() => setHasError(true)}
    />
  );
};

const styles = StyleSheet.create({
  errorContainer: {
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default PostVideoItem;
