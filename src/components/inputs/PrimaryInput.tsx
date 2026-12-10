import { BaseTextInput, BaseTextInputProps } from '~/components/rn-components';
import { Typography } from '~/constants';
import * as React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { SvgProps } from 'react-native-svg';
import { useTheme } from '~/hooks';
import { EyeHideIcon, EyeShowIcon } from '~/assets/svgs';
import useBlurOnKeyboardHide from './useBlurOnKeyboardHide';

type IconSlot = React.FC<SvgProps> | React.ReactNode;

interface PrimaryInputProps extends BaseTextInputProps {
  RightComponent?: IconSlot;
  LeftComponent?: IconSlot;
  containerStyle?: StyleProp<ViewStyle>;
}

const renderIcon = (Icon: IconSlot, size: number, color: string) => {
  if (!Icon) {
    return null;
  }
  if (React.isValidElement(Icon)) {
    return Icon;
  }
  if (typeof Icon === 'function' || typeof Icon === 'object') {
    return React.createElement(Icon as React.FC<SvgProps>, {
      width: size,
      height: size,
      color,
    });
  }
  return Icon;
};

const PrimaryInput = React.forwardRef<TextInput, PrimaryInputProps>(
  (
    {
      LeftComponent,
      RightComponent,
      containerStyle,
      style,
      onFocus,
      onBlur,
      secureTextEntry,
      editable = true,
      ...textProps
    },
    forwardedRef,
  ) => {
    const { theme } = useTheme();
    const [isFocused, setIsFocused] = React.useState(false);
    const [isSecureVisible, setIsSecureVisible] = React.useState(false);
    const ref = React.useRef<TextInput>(null);
    React.useImperativeHandle(forwardedRef, () => ref.current as TextInput);

    useBlurOnKeyboardHide(ref, isFocused);

    const accent = theme.facebookBlue ?? '#246BFD';
    const iconColor = isFocused
      ? accent
      : textProps.value
      ? theme.icon
      : theme.placeholder ?? '#9e9e9e';

    const handleFocus: TextInputProps['onFocus'] = e => {
      setIsFocused(true);
      onFocus?.(e);
    };
    const handleBlur: TextInputProps['onBlur'] = e => {
      setIsFocused(false);
      onBlur?.(e);
    };

    const EyeIcon = isSecureVisible ? EyeHideIcon : EyeShowIcon;

    return (
      <Pressable
        disabled={!editable}
        onPress={() => ref.current?.focus()}
        style={[
          styles.container,
          { backgroundColor: theme.input },
          isFocused && { borderColor: accent },
          !editable && styles.disabled,
          containerStyle,
        ]}
      >
        {!!LeftComponent && (
          <View style={styles.left}>
            {renderIcon(LeftComponent, 22, iconColor)}
          </View>
        )}
        <BaseTextInput
          ref={ref}
          typography={Typography.bodyMedium.large}
          placeholderTextColor={
            textProps.placeholderTextColor ?? theme.placeholder ?? '#9e9e9e'
          }
          selectionColor={accent}
          cursorColor={accent}
          editable={editable}
          secureTextEntry={secureTextEntry && !isSecureVisible}
          {...textProps}
          style={[styles.input, style]}
          onFocus={handleFocus}
          onBlur={handleBlur}
        />
        {secureTextEntry && (
          <Pressable
            hitSlop={8}
            style={styles.right}
            onPress={() => setIsSecureVisible(v => !v)}
            accessibilityRole="button"
            accessibilityLabel={
              isSecureVisible ? 'Hide password' : 'Show password'
            }
          >
            <EyeIcon width={20} height={20} color={iconColor} />
          </Pressable>
        )}
        {!!RightComponent && (
          <View style={styles.right}>
            {renderIcon(RightComponent, 20, iconColor)}
          </View>
        )}
      </Pressable>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  disabled: {
    opacity: 0.5,
  },
  left: {
    marginRight: 8,
  },
  right: {
    marginLeft: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
  },
});

export default PrimaryInput;
