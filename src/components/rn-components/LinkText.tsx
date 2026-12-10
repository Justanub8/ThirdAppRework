import React, { useMemo } from 'react';
import { Linking, StyleSheet, Text } from 'react-native';
import BaseText, { BaseTextProps } from './BaseText';
import { useTheme } from '~/hooks';
import { splitLinks } from '~/utils/linkUtils';

export interface LinkTextProps extends Omit<BaseTextProps, 'children'> {
  children?: string | null;
  /** Link color; defaults to theme.blue. */
  linkColor?: string;
  /** Long-press on a link (e.g. to keep a message's context menu working). */
  onLinkLongPress?: () => void;
}

const openLink = (url: string) => {
  Linking.openURL(url).catch(err => console.log('Could not open link:', err));
};

/** Text that turns web links into tappable links and leaves the rest as plain text. */
const LinkText = ({
  children,
  linkColor,
  onLinkLongPress,
  ...props
}: LinkTextProps) => {
  const { theme } = useTheme();
  const parts = useMemo(() => splitLinks(children ?? ''), [children]);
  const color = linkColor ?? theme.blue;

  return (
    <BaseText {...props}>
      {parts.map((part, i) =>
        part.url ? (
          <Text
            key={i}
            style={[styles.link, { color }]}
            onPress={() => openLink(part.url!)}
            onLongPress={onLinkLongPress}
          >
            {part.text}
          </Text>
        ) : (
          part.text
        ),
      )}
    </BaseText>
  );
};

const styles = StyleSheet.create({
  link: {
    textDecorationLine: 'underline',
  },
});

export default React.memo(LinkText);
