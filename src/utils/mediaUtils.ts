import { t } from '~/locales/i18n';
import { Alert, Platform } from 'react-native';
import Config from 'react-native-config';
import RNFS from 'react-native-fs';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import { createThumbnail } from 'react-native-create-thumbnail';

export const VIDEO_EXTENSIONS = [
  'mp4',
  'mov',
  'avi',
  'mkv',
  'webm',
  '3gp',
  'm4v',
] as const;
export const VIDEO_REGEX = /\.(mp4|mov|avi|mkv|webm|3gp|m4v)(\?.*)?$/i;
export const IMAGE_REGEX = /\.(jpe?g|png|webp|gif|heic|heif)(\?.*)?$/i;

export const formatDuration = (seconds?: number | null): string => {
  if (!seconds || seconds <= 0) return '';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

export const isVideoMedia = (
  media?: unknown,
  fileName?: string,
  isVideoHint?: boolean,
): boolean => {
  if (isVideoHint) return true;
  if (!media && !fileName) return false;

  if (typeof media === 'string') {
    if (VIDEO_REGEX.test(media)) return true;
    if (fileName && VIDEO_REGEX.test(fileName)) return true;
    return false;
  }
  if (typeof media === 'object' && media !== null) {
    const m = media as {
      playableDuration?: number;
      type?: string;
      uri?: string;
      url?: string;
      filename?: string;
    };
    if (m.playableDuration && m.playableDuration > 0) return true;
    if (typeof m.type === 'string') {
      const lowerType = m.type.toLowerCase();
      if (lowerType === 'video' || lowerType.startsWith('video/')) return true;
    }
    if (m.uri && VIDEO_REGEX.test(m.uri)) return true;
    if (m.url && VIDEO_REGEX.test(m.url)) return true;
    if (m.filename && VIDEO_REGEX.test(m.filename)) return true;
  }

  if (fileName && VIDEO_REGEX.test(fileName)) return true;
  return false;
};

export const getMediaMimeType = (
  uri: string,
  customFilename?: string,
  isExplicitVideo?: boolean,
): string => {
  const cleanUri = uri.split('?')[0];
  const rawName = customFilename || cleanUri.split('/').pop() || '';
  const match = /\.(\w+)$/.exec(rawName);
  const ext = match ? match[1].toLowerCase() : isExplicitVideo ? 'mp4' : 'jpg';
  const isVideo =
    isExplicitVideo || (VIDEO_EXTENSIONS as readonly string[]).includes(ext);

  if (isVideo) {
    if (ext === 'mov') return 'video/quicktime';
    if (ext === 'mp4') return 'video/mp4';
    return `video/${ext}`;
  }

  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'heic' || ext === 'heif') return 'image/heic';
  return 'image/jpeg';
};

export const formatMediaUrl = (url?: string): string => {
  if (!url) return '';

  // Direct SeaweedFS S3 URL: http(s)://<host>:9000/<bucket>/<key>
  const storagePattern = /https?:\/\/[^/]+:9000\/[^/]+\/(.+)$/;
  const storageMatch = url.match(storagePattern);

  if (storageMatch) {
    const key = storageMatch[1];
    const baseApi = (Config.BASE_API_URL || '')
      .replace(/\/api\/?$/, '')
      .replace(/\/+$/, '');

    if (
      baseApi &&
      (baseApi.startsWith('https://') || !baseApi.includes(':5050'))
    ) {
      return `${baseApi}/media/file/${key}`;
    }

    let host = 'localhost';
    if (baseApi) {
      try {
        const match = baseApi.match(/https?:\/\/([^:/]+)/);
        if (
          match &&
          match[1] &&
          match[1] !== 'localhost' &&
          match[1] !== '127.0.0.1'
        ) {
          host = match[1];
        }
      } catch {}
    }

    if (
      Platform.OS === 'android' &&
      (host === 'localhost' || host === '127.0.0.1')
    ) {
      host = '10.0.2.2';
    }

    return url.replace(/localhost:9000|127\.0\.0\.1:9000/, `${host}:9000`);
  }

  if (url.includes('localhost:9000') || url.includes('127.0.0.1:9000')) {
    const baseApi = (Config.BASE_API_URL || '')
      .replace(/\/api\/?$/, '')
      .replace(/\/+$/, '');
    if (baseApi && baseApi.startsWith('https://')) {
      const parts = url.split(/social-media\//);
      if (parts.length > 1) {
        return `${baseApi}/media/file/${parts[1]}`;
      }
    }
  }

  return url;
};

export const resolveLocalMediaUri = async (
  uri: string,
  fileName?: string,
  isVideoHint?: boolean,
): Promise<string> => {
  if (uri.startsWith('file://')) {
    return uri;
  }

  const isVideo = isVideoMedia(uri, fileName, isVideoHint);
  const extMatch = /\.(\w+)(\?.*)?$/.exec(uri);
  const ext = extMatch ? `.${extMatch[1]}` : isVideo ? '.mp4' : '.jpg';
  const name =
    fileName ||
    `${isVideo ? 'video' : 'media'}_${Date.now()}${
      ext.startsWith('.') ? ext : `.${ext}`
    }`;
  const destPath = `${RNFS.CachesDirectoryPath}/${name}`;

  try {
    if (Platform.OS === 'android' && uri.startsWith('content://')) {
      await RNFS.copyFile(uri, destPath);
      return `file://${destPath}`;
    }

    if (Platform.OS === 'ios' && uri.startsWith('assets-library://')) {
      if (isVideo && RNFS.copyAssetsVideoIOS) {
        try {
          const copiedPath = await RNFS.copyAssetsVideoIOS(uri, destPath);
          return copiedPath.startsWith('file://')
            ? copiedPath
            : `file://${copiedPath}`;
        } catch (videoErr) {
          console.log(
            'Error copyAssetsVideoIOS from assets-library:',
            videoErr,
          );
        }
      }
      await RNFS.copyAssetsFileIOS(uri, destPath, 0, 0);
      return `file://${destPath}`;
    }

    await RNFS.copyFile(uri, destPath);
    return `file://${destPath}`;
  } catch (error) {
    console.log('Error resolving local media uri:', error);
    return uri;
  }
};

export async function uploadMediaFromUri(
  uri: string,
  mediaType: 'photo' | 'video' | 'image',
  getUploadUrlFn?: (
    fileName: string,
    contentType: string,
  ) => Promise<{ uploadUrl: string; key: string }>,
): Promise<{
  key: string;
  uploadUrl: string;
  contentType: string;
  fileName: string;
}> {
  const isVideo =
    mediaType === 'video' || mediaType === 'photo'
      ? mediaType === 'video'
      : isVideoMedia(uri);
  const ext =
    uri.match(/\.(\w+)(\?.*)?$/)?.[1]?.toLowerCase() ||
    (isVideo ? 'mp4' : 'jpg');
  const contentType = getMediaMimeType(uri, undefined, isVideo);
  const fileName = `${Date.now()}.${ext}`;

  const localUri = await resolveLocalMediaUri(uri, fileName, isVideo);

  let uploadUrl = '';
  let key = '';

  if (getUploadUrlFn) {
    const res = await getUploadUrlFn(fileName, contentType);
    uploadUrl = res.uploadUrl;
    key = res.key;
  } else {
    const { mediaApi } = await import('~/api');
    const res = await mediaApi.getUploadUrl({
      filename: fileName,
      contentType,
    });
    uploadUrl = res.data.uploadUrl;
    key = res.data.key;
  }

  const response = await fetch(localUri);
  const blob = await response.blob();

  const res = await fetch(uploadUrl, {
    method: 'PUT',
    body: blob,
    headers: { 'Content-Type': contentType },
  });

  if (!res.ok) {
    throw new Error(t('create.media.uploadFailed', { status: res.status }));
  }

  if (localUri.startsWith(`file://${RNFS.CachesDirectoryPath}`)) {
    RNFS.unlink(localUri.replace('file://', '')).catch(() => {});
  }

  return { key, uploadUrl, contentType, fileName };
}

const thumbnailCache = new Map<string, string>();

export const getVideoThumbnail = async (
  url?: string,
): Promise<string | null> => {
  if (!url) return null;
  const formattedUrl = formatMediaUrl(url);
  if (thumbnailCache.has(formattedUrl)) {
    return thumbnailCache.get(formattedUrl)!;
  }
  try {
    const res = await createThumbnail({
      url: formattedUrl,
      timeStamp: 100,
    });
    if (res?.path) {
      thumbnailCache.set(formattedUrl, res.path);
      return res.path;
    }
  } catch {}
  return null;
};

export const saveMediaToDevice = async (
  mediaUrl: string,
  mediaType: 'image' | 'video' = 'image',
): Promise<boolean> => {
  try {
    const fullUrl = formatMediaUrl(mediaUrl);
    const cleanUrl = mediaUrl.split('?')[0];
    const match = cleanUrl.match(/\.([a-zA-Z0-9]+)$/);
    const urlExt = match ? match[1].toLowerCase() : '';

    let ext = mediaType === 'video' ? 'mp4' : 'jpg';
    if (mediaType === 'video') {
      if (['mp4', 'mov', 'webm', 'm4v', '3gp', 'avi'].includes(urlExt)) {
        ext = urlExt;
      }
    } else {
      if (['webp', 'jpg', 'jpeg', 'png', 'gif', 'heic'].includes(urlExt)) {
        ext = urlExt;
      }
    }

    const tempPath = `${
      RNFS.CachesDirectoryPath
    }/download_${Date.now()}.${ext}`;
    const downloadResult = await RNFS.downloadFile({
      fromUrl: fullUrl,
      toFile: tempPath,
    }).promise;

    if (
      downloadResult.statusCode !== 200 &&
      downloadResult.statusCode !== 206
    ) {
      throw new Error(t('create.media.downloadFailed'));
    }
    await CameraRoll.saveAsset(`file://${tempPath}`, {
      type: mediaType === 'video' ? 'video' : 'photo',
    });
    await RNFS.unlink(tempPath).catch(() => {});
    Alert.alert(
      t('create.success'),
      mediaType === 'video'
        ? t('create.media.savedVideo')
        : t('create.media.savedPhoto'),
    );
    return true;
  } catch (error) {
    console.log('Lỗi không tải được media:', error);
    Alert.alert(t('common.error'), t('create.media.saveFailed'));
    return false;
  }
};
