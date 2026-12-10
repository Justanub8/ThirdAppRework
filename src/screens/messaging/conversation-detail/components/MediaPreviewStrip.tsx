import React, { useMemo } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { FastImage } from '~/components/rn-components';
import { PlayIcon } from '~/assets/svgs';
import { Theme, useTheme } from '~/hooks';
import { ISharedMedia } from '~/interfaces';
import { Navigation } from '~/utils';

/** Row of the latest shared photos/videos; tapping one opens it full screen. */
export const MediaPreviewStrip = ({ media }: { media: ISharedMedia[] }) => {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  if (media.length === 0) return null;

  return (
    <View style={styles.row}>
      {media.map(m => {
        const isVideo = m.type === 'video';
        const preview = m.thumbnailUrl || (isVideo ? null : m.url);
        return (
          <TouchableOpacity
            key={m.id}
            activeOpacity={0.85}
            style={styles.item}
            onPress={() =>
              Navigation.goToDetailMedia(
                m.url,
                isVideo ? 'video' : 'image',
                m.thumbnailUrl ?? undefined,
              )
            }
          >
            {preview ? (
              <FastImage
                source={{ uri: preview }}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
              />
            ) : null}
            {isVideo ? (
              <View style={styles.play}>
                <PlayIcon width={12} height={12} color="#FFFFFF" />
              </View>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const getStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      gap: 6,
      paddingHorizontal: 16,
      paddingBottom: 14,
    },
    item: {
      flex: 1,
      maxWidth: '25%',
      aspectRatio: 1,
      borderRadius: 8,
      overflow: 'hidden',
      backgroundColor: theme.darkCard,
    },
    play: { position: 'absolute', top: 4, right: 4 },
  });
