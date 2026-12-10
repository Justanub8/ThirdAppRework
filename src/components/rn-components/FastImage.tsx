import React, { useEffect, useMemo, useState } from 'react';
import { Image, ImageResizeMode } from 'react-native';
import FImage, {
  FastImageProps as FIProps,
  Source,
} from '@d11/react-native-fast-image';
import { formatMediaUrl } from '~/utils';

export interface FastImageProps extends FIProps {
  trueSize?: boolean;
}

const FastImage = (props: FastImageProps) => {
  const [error, setError] = useState(false);
  const [trueSize, setTrueSize] = useState<
    { width: number; height: number } | undefined
  >();

  // Memoize on the source's primitive fields rather than object identity, so
  // callers passing inline `source={{ uri }}` don't reset state every render.
  const sourceObj =
    props.source && typeof props.source === 'object'
      ? (props.source as Source)
      : undefined;
  const sourceUri = sourceObj?.uri;
  const sourcePriority = sourceObj?.priority;
  const sourceCache = sourceObj?.cache;
  const sourceHeadersKey = sourceObj?.headers
    ? JSON.stringify(sourceObj.headers)
    : undefined;
  const sourceNumber =
    typeof props.source === 'number' ? props.source : undefined;

  const formattedSource = useMemo(() => {
    if (sourceUri) {
      return {
        ...(props.source as Source),
        uri: formatMediaUrl(sourceUri),
      };
    }
    return props.source;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceUri, sourcePriority, sourceCache, sourceHeadersKey, sourceNumber]);

  useEffect(() => {
    setError(false);

    const _source = formattedSource as Source;
    if (_source?.uri && props.trueSize) {
      Image.getSize(_source?.uri)
        .then(res => {
          setTrueSize(res);
        })
        .catch(() => {});
    } else {
      setTrueSize(undefined);
    }
  }, [formattedSource, props.trueSize]);

  const rawUri =
    formattedSource &&
    typeof formattedSource === 'object' &&
    'uri' in formattedSource
      ? (formattedSource as Source).uri
      : undefined;

  if (error && rawUri) {
    return (
      <Image
        {...(props as any)}
        source={{ uri: rawUri }}
        style={[
          props.style,
          props.trueSize &&
            trueSize && { aspectRatio: trueSize.width / trueSize.height },
        ]}
        resizeMode={
          (props.resizeMode as unknown as ImageResizeMode) || 'contain'
        }
      />
    );
  }

  const source = error
    ? props.defaultSource
    : typeof formattedSource === 'number'
    ? formattedSource
    : rawUri
    ? formattedSource
    : props.defaultSource;

  return (
    <FImage
      {...props}
      style={[
        props.style,
        props.trueSize &&
          trueSize && { aspectRatio: trueSize?.width / trueSize?.height },
      ]}
      source={source}
      onError={() => setError(true)}
    />
  );
};

const isSourceEqual = (
  a: FastImageProps['source'],
  b: FastImageProps['source'],
) => {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const sa = a as Source;
  const sb = b as Source;
  return (
    sa.uri === sb.uri &&
    sa.priority === sb.priority &&
    sa.cache === sb.cache &&
    (sa.headers === sb.headers ||
      JSON.stringify(sa.headers) === JSON.stringify(sb.headers))
  );
};

const isShallowObjectEqual = (a: object, b: object) => {
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every(
    k =>
      (a as Record<string, unknown>)[k] === (b as Record<string, unknown>)[k],
  );
};

// Style is compared one level deep (array elements / object values by
// identity) so inline `[styles.x, { borderRadius }]` styles don't defeat memo.
const isStyleEqual = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
      return false;
    }
    return a.every(
      (item, i) =>
        item === b[i] ||
        (!!item &&
          !!b[i] &&
          typeof item === 'object' &&
          typeof b[i] === 'object' &&
          !Array.isArray(item) &&
          !Array.isArray(b[i]) &&
          isShallowObjectEqual(item, b[i])),
    );
  }
  return isShallowObjectEqual(a, b);
};

const arePropsEqual = (prev: FastImageProps, next: FastImageProps) => {
  const keys = new Set([...Object.keys(prev), ...Object.keys(next)]);
  for (const key of keys) {
    const k = key as keyof FastImageProps;
    if (k === 'source') {
      if (!isSourceEqual(prev.source, next.source)) return false;
    } else if (k === 'style') {
      if (!isStyleEqual(prev.style, next.style)) return false;
    } else if (prev[k] !== next[k]) {
      return false;
    }
  }
  return true;
};

export default React.memo(FastImage, arePropsEqual);
