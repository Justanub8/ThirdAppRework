import {
  View,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import React, {
  useRef,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { VideoRef, OnLoadData, OnProgressData } from 'react-native-video';
import { useSharedValue } from 'react-native-reanimated';
import ReelOverlay from '~/components/reel/ReelOverlay';
import { IReel } from '~/interfaces/reel';
import { MutedIcon, PlayIcon, UnmutedIcon } from '~/assets/svgs';
import { BaseText, BaseVideo, FastImage } from '~/components/rn-components';
import { Typography } from '~/constants';
import { useTranslation } from 'react-i18next';

type VideoReelProps = {
  reel: IReel;
  isActive: boolean;
  /**
   * Whether this reel is close enough to the active one (|index - activeIndex| <= 1)
   * to keep a video player mounted. When false, only the poster image is rendered.
   */
  shouldMountPlayer?: boolean;
};

const VideoReel = ({
  reel,
  isActive,
  shouldMountPlayer = true,
}: VideoReelProps) => {
  const { t } = useTranslation();
  const videoRef = useRef<VideoRef>(null);

  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isSeeking, _setIsSeeking] = useState(false);
  const [playSpeed, setPlaySpeed] = useState(1);
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Progress lives on the UI thread so it doesn't re-render this component.
  const progress = useSharedValue(0);
  const durationRef = useRef(1);
  const isSeekingRef = useRef(isSeeking);
  isSeekingRef.current = isSeeking;

  useEffect(() => {
    setHasError(false);
    setIsPaused(false);
    setIsLoading(true);
  }, [reel.media?.url]);

  useEffect(() => {
    if (!isActive) {
      setIsPaused(false);
    }
  }, [isActive]);

  const togglePlayPause = useCallback(() => {
    if (hasError) return;
    setIsPaused(prev => !prev);
  }, [hasError]);

  const handleSpeedUp = useCallback(() => {
    if (hasError) return;
    setPlaySpeed(2);
  }, [hasError]);

  const handleSpeedReset = useCallback(() => {
    if (hasError) return;
    setPlaySpeed(1);
  }, [hasError]);

  const toggleMute = useCallback(() => setIsMuted(prev => !prev), []);

  const handleProgress = useCallback(
    (data: OnProgressData) => {
      if (isSeekingRef.current) return;
      const duration = durationRef.current;
      progress.value = duration > 0 ? data.currentTime / duration : 0;
    },
    [progress],
  );

  const handleLoadStart = useCallback(() => setIsLoading(true), []);
  const handleReadyForDisplay = useCallback(() => setIsLoading(false), []);
  const handleLoad = useCallback((meta: OnLoadData) => {
    setIsLoading(false);
    durationRef.current = meta.duration;
  }, []);
  const handleBuffer = useCallback(
    (data: { isBuffering?: boolean }) =>
      setIsLoading(Boolean(data?.isBuffering)),
    [],
  );
  const handleError = useCallback(() => {
    setIsLoading(false);
    setHasError(true);
  }, []);

  const thumbnailUrl = reel.media?.thumbnailUrl;
  const posterSource = useMemo(
    () => (thumbnailUrl ? { uri: thumbnailUrl } : undefined),
    [thumbnailUrl],
  );

  const renderMedia = () => {
    if (hasError) {
      return (
        <View style={[StyleSheet.absoluteFill, styles.errorContainer]}>
          <BaseText color="#FFFFFF" typography={Typography.bodyMedium.medium}>
            {t('feed.reel.videoUnavailable')}
          </BaseText>
        </View>
      );
    }
    if (!shouldMountPlayer) {
      return posterSource ? (
        <FastImage
          source={posterSource}
          style={StyleSheet.absoluteFill}
          resizeMode="contain"
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.posterFallback]} />
      );
    }
    return (
      <BaseVideo
        ref={videoRef}
        uri={reel.media?.url}
        posterUri={thumbnailUrl}
        style={StyleSheet.absoluteFill}
        resizeMode="contain"
        paused={!isActive || isPaused}
        muted={isMuted}
        repeat={true}
        onLoadStart={handleLoadStart}
        onReadyForDisplay={handleReadyForDisplay}
        onLoad={handleLoad}
        onBuffer={handleBuffer}
        onProgress={handleProgress}
        progressUpdateInterval={250}
        rate={playSpeed}
        onError={handleError}
      />
    );
  };

  return (
    <View style={styles.container}>
      {!hasError && (
        <View style={styles.videoControl}>
          <TouchableOpacity
            style={styles.touchSide}
            activeOpacity={1}
            onPressIn={handleSpeedUp}
            onPressOut={handleSpeedReset}
          />

          <TouchableOpacity
            style={styles.touchCenter}
            activeOpacity={1}
            onPress={togglePlayPause}
          />

          <TouchableOpacity
            style={styles.touchSide}
            activeOpacity={1}
            onPressIn={handleSpeedUp}
            onPressOut={handleSpeedReset}
          />
        </View>
      )}

      {renderMedia()}

      {!hasError && (
        <View
          style={[StyleSheet.absoluteFill, styles.darkOverlay]}
          pointerEvents="none"
        />
      )}

      {isLoading && !hasError && isActive && !isPaused && (
        <View style={styles.centerLoading} pointerEvents="none">
          <ActivityIndicator size="large" color="#FFFFFF" />
        </View>
      )}

      {!hasError && isActive && isPaused && (
        <View style={styles.centerControls} pointerEvents="box-none">
          <TouchableOpacity style={styles.muteButton} onPress={toggleMute}>
            {isMuted ? (
              <MutedIcon height={40} width={40} color={'#FFFFFF'} />
            ) : (
              <UnmutedIcon height={40} width={40} color={'#FFFFFF'} />
            )}
          </TouchableOpacity>
          <View style={styles.controlsSpacer} />
          <PlayIcon
            style={styles.playButton}
            height={40}
            width={40}
            onPress={togglePlayPause}
          />
        </View>
      )}

      <ReelOverlay reel={reel} progress={progress} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  darkOverlay: {
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  errorContainer: {
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  posterFallback: {
    backgroundColor: '#000000',
  },
  centerLoading: {
    ...(StyleSheet.absoluteFill as object),
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 4,
  },
  centerControls: {
    ...(StyleSheet.absoluteFill as object),
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
  controlsSpacer: {
    height: 24,
  },
  muteButton: {
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  playButton: {
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  videoControl: {
    ...(StyleSheet.absoluteFill as object),
    flexDirection: 'row',
    flex: 1,
    zIndex: 4,
  },
  touchSide: {
    width: '33%',
    height: '100%',
  },
  touchCenter: {
    flexGrow: 1,
    flex: 1,
    height: '100%',
  },
});

export default React.memo(VideoReel);
