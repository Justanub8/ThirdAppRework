import React, { useMemo } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { BaseText } from '~/components';
import { RightArrow } from '~/assets/svgs';
import { Typography } from '~/constants';
import { Theme, useTheme } from '~/hooks';

interface DetailSectionProps {
  title: string;
  /** Rendered on the right of the title (e.g. an "add" button). */
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

/** Titled, rounded card that groups related rows. */
export const DetailSection = ({
  title,
  headerRight,
  children,
}: DetailSectionProps) => {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  return (
    <View style={styles.group}>
      {headerRight ? (
        <View style={styles.headerRow}>
          <BaseText
            typography={Typography.bodyBold.medium}
            color={theme.placeholder}
          >
            {title}
          </BaseText>
          {headerRight}
        </View>
      ) : (
        <BaseText
          typography={Typography.bodyBold.medium}
          color={theme.placeholder}
          style={styles.title}
        >
          {title}
        </BaseText>
      )}
      <View style={styles.card}>{children}</View>
    </View>
  );
};

export const DetailDivider = () => {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  return <View style={styles.divider} />;
};

interface DetailRowProps {
  icon: React.ReactNode;
  label: string;
  onPress?: () => void;
  /** Label colour; defaults to the theme text colour. */
  color?: string;
  /** Show the trailing chevron. */
  chevron?: boolean;
  /** Custom trailing element (replaces the chevron). */
  right?: React.ReactNode;
}

/** A single icon + label row. A plain View when it has no `onPress`. */
export const DetailRow = ({
  icon,
  label,
  onPress,
  color,
  chevron = false,
  right,
}: DetailRowProps) => {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  const content = (
    <>
      <View style={styles.rowLeft}>
        <View style={styles.iconBox}>{icon}</View>
        <BaseText typography={Typography.bodyMedium.medium} color={color}>
          {label}
        </BaseText>
      </View>
      {right ??
        (chevron ? (
          <RightArrow width={18} height={18} color={theme.placeholder} />
        ) : null)}
    </>
  );
  if (right && !onPress) return <View style={styles.row}>{content}</View>;
  return (
    <TouchableOpacity style={styles.row} activeOpacity={0.6} onPress={onPress}>
      {content}
    </TouchableOpacity>
  );
};

export const getStyles = (theme: Theme) =>
  StyleSheet.create({
    group: { paddingHorizontal: 16 },
    title: { marginBottom: 8, marginLeft: 4 },
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
      paddingHorizontal: 4,
    },
    card: {
      backgroundColor: theme.sheet || '#1E1E1E',
      borderRadius: 14,
      overflow: 'hidden',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 14,
      paddingHorizontal: 16,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: theme.border,
      marginLeft: 52,
    },
    rowLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      flex: 1,
    },
    iconBox: {
      width: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
