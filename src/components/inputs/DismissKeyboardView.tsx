import * as React from 'react';
import { Keyboard, Pressable, StyleProp, ViewStyle } from 'react-native';

interface DismissKeyboardViewProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Wrap screen content with this so tapping any empty area (anything that
 * isn't itself a touchable) dismisses the keyboard and unfocuses the input.
 * Buttons and other touchables inside keep working normally.
 */
const DismissKeyboardView = ({ children, style }: DismissKeyboardViewProps) => (
  <Pressable style={style} onPress={Keyboard.dismiss} accessible={false}>
    {children}
  </Pressable>
);

export default DismissKeyboardView;
