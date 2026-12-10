import { StyleSheet, View } from 'react-native';
import React, { useMemo } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DismissKeyboardView, PrimaryInput } from '~/components/inputs';
import { SearchLightIcon } from '~/assets/svgs';
import { Theme, useTheme } from '~/hooks';
import { useTranslation } from 'react-i18next';

const Explore = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <DismissKeyboardView style={styles.flex}>
        <View style={styles.searchHeader}>
          <PrimaryInput
            placeholder={t('feed.explore.searchPlaceholder')}
            LeftComponent={SearchLightIcon}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>
      </DismissKeyboardView>
    </SafeAreaView>
  );
};

const getStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    flex: {
      flex: 1,
    },
    searchHeader: {
      paddingHorizontal: 8,
      paddingBottom: 8,
    },
  });

export default Explore;
