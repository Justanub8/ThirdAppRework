import * as React from 'react';
import { Keyboard, TextInput } from 'react-native';

/**
 * Blurs the input when the keyboard is hidden by something other than
 * Keyboard.dismiss() (e.g. Android back button, swipe-down on iOS), so the
 * focused styling never gets stuck on.
 */
const useBlurOnKeyboardHide = (
  ref: React.RefObject<TextInput | null>,
  isFocused: boolean,
) => {
  React.useEffect(() => {
    if (!isFocused) {
      return;
    }
    const sub = Keyboard.addListener('keyboardDidHide', () => {
      ref.current?.blur();
    });
    return () => sub.remove();
  }, [ref, isFocused]);
};

export default useBlurOnKeyboardHide;
