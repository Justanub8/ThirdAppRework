import { useTranslation } from 'react-i18next';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import React from 'react';
import { useTheme, Theme } from '~/hooks';
import ActionSheet, {
  SheetManager,
  SheetProps,
} from 'react-native-actions-sheet';
import { BaseText } from '~/components/rn-components';
import { Typography } from '~/constants';
import { Navigation } from '~/utils';

const CreateSheet = (props: SheetProps<'CreateSheet'>) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const styles = getStyles(theme);
  return (
    <ActionSheet
      id={props.sheetId}
      gestureEnabled={true}
      closeOnTouchBackdrop={true}
      closeOnPressBack={true}
      indicatorStyle={styles.indicator}
      containerStyle={styles.container}
    >
      <View style={{ flex: 1 }}>
        <View style={styles.header}>
          <BaseText style={styles.title}>{t('create.sheet.title')}</BaseText>
        </View>
        <TouchableOpacity
          style={styles.item}
          onPress={async () => {
            // Close the sheet first: iOS can't present the picker over a dismissing modal.
            await SheetManager.hide(props.sheetId);
            Navigation.goToSelectPostMedia();
          }}
        >
          <BaseText typography={Typography.bodyBold.large}>
            {t('create.sheet.post')}
          </BaseText>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.item}
          onPress={async () => {
            // Close the sheet first: iOS can't present the picker over a dismissing modal.
            await SheetManager.hide(props.sheetId);
            Navigation.goToSelectStoryMedia();
          }}
        >
          <BaseText typography={Typography.bodyBold.large}>
            {t('create.sheet.story')}
          </BaseText>
        </TouchableOpacity>
        <TouchableOpacity style={styles.item}>
          <BaseText typography={Typography.bodyBold.large}>
            {t('create.sheet.highlight')}
          </BaseText>
        </TouchableOpacity>
        <TouchableOpacity style={styles.item}>
          <BaseText typography={Typography.bodyBold.large}>
            {t('create.sheet.live')}
          </BaseText>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.item}
          onPress={async () => {
            // Close the sheet first: iOS can't present the picker over a dismissing modal.
            await SheetManager.hide(props.sheetId);
            Navigation.goToSelectReelMedia();
          }}
        >
          <BaseText typography={Typography.bodyBold.large}>
            {t('create.sheet.reel')}
          </BaseText>
        </TouchableOpacity>
      </View>
    </ActionSheet>
  );
};

const getStyles = (theme: Theme) =>
  StyleSheet.create({
    indicator: {
      width: 44,
      height: 5,
      backgroundColor: theme.placeholder,
      borderRadius: 3,
      marginTop: 8,
    },
    container: {
      height: '50%',
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      backgroundColor: theme.sheet,
    },
    header: {
      borderBottomColor: theme.divider,
      borderBottomWidth: 1,
      paddingBottom: 8,
    },
    title: {
      fontSize: 16,
      fontWeight: 'bold',
      marginVertical: 6,
      textAlign: 'center',
    },
    item: {
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
  });

export default CreateSheet;
