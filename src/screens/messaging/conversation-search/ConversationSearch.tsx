import { useTranslation } from 'react-i18next';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp, useRoute } from '@react-navigation/native';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Avatar, BaseText, CustomHeader } from '~/components';
import { PrimaryInput } from '~/components/inputs';
import { ArrowToLeft, SearchLightIcon } from '~/assets/svgs';
import { Typography } from '~/constants';
import { Theme, useTheme } from '~/hooks';
import useDebounce from '~/hooks/useDebounce';
import { messageApi } from '~/api';
import { IMessage } from '~/interfaces';
import { AuthenticatedStackParamList } from '~/navigation/types';
import { Navigation, splitByMatch } from '~/utils';

type RouteProps = RouteProp<AuthenticatedStackParamList, 'ConversationSearch'>;

/** Must match SEARCH_MIN_LENGTH on the server. */
const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 350;
const PAGE_SIZE = 20;

const keyExtractor = (item: IMessage, index: number) =>
  item.id || `result-${index}`;

const ConversationSearch = () => {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const styles = useMemo(() => getStyles(theme), [theme]);
  const route = useRoute<RouteProps>();
  const id = route.params?.id;

  const [term, setTerm] = useState('');
  const query = useDebounce(term.trim(), DEBOUNCE_MS);
  const isQueryValid = query.length >= MIN_QUERY_LENGTH;

  const {
    data,
    isFetching,
    isFetchingNextPage,
    isPending,
    isError,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: ['message-search', id, query],
    enabled: !!id && isQueryValid,
    initialPageParam: null as number | null,
    // `signal` aborts the request when the term changes mid-flight.
    queryFn: async ({ pageParam, signal }) => {
      const res = await messageApi.searchMessages(
        id!,
        query,
        pageParam,
        PAGE_SIZE,
        signal,
      );
      return res.data;
    },
    getNextPageParam: lastPage => lastPage.nextCursor ?? undefined,
    // Keep showing the previous results while the next term loads.
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  // With keepPreviousData, results would linger after clearing the input.
  const results = useMemo(
    () => (isQueryValid ? data?.pages.flatMap(p => p.data) ?? [] : []),
    [data, isQueryValid],
  );

  const handleEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleOpenResult = useCallback(
    (item: IMessage) => {
      if (!id || !item.seq) return;
      Keyboard.dismiss();
      Navigation.goToConversationAt(id, item.seq);
    },
    [id],
  );

  const renderItem = useCallback(
    ({ item }: { item: IMessage }) => {
      const sender = item.sender;
      const senderName = sender?.name || sender?.username || t('common.user');
      const segments = splitByMatch(item.content || '', query);

      return (
        <TouchableOpacity
          style={styles.resultItem}
          activeOpacity={0.7}
          onPress={() => handleOpenResult(item)}
        >
          <Avatar url={sender?.avatarUrl} size={40} disabled />
          <View style={styles.resultBody}>
            <View style={styles.resultHeader}>
              <BaseText
                typography={Typography.bodyBold.small}
                numberOfLines={1}
                style={styles.flex1}
              >
                {senderName}
              </BaseText>
              <BaseText
                typography={Typography.bodyRegular.xSmall}
                color={theme.subtext}
              >
                {dayjs(item.createdAt).format('HH:mm DD/MM/YYYY')}
              </BaseText>
            </View>
            <BaseText
              typography={Typography.bodyRegular.medium}
              color={theme.text}
              numberOfLines={3}
            >
              {segments.map((seg, i) =>
                seg.match ? (
                  <Text key={i} style={styles.matchText}>
                    {seg.text}
                  </Text>
                ) : (
                  seg.text
                ),
              )}
            </BaseText>
          </View>
        </TouchableOpacity>
      );
    },
    [query, styles, theme.subtext, theme.text, handleOpenResult, t],
  );

  const renderEmpty = useCallback(() => {
    let message: string | null = null;
    if (!isQueryValid) {
      message = t('messaging.search.minLength', { count: MIN_QUERY_LENGTH });
    } else if (isPending || (isFetching && results.length === 0)) {
      return (
        <View style={styles.center}>
          <ActivityIndicator size="small" color={theme.subtext} />
        </View>
      );
    } else if (isError) {
      message = t('messaging.search.error');
    } else {
      message = t('messaging.search.noResults', { query });
    }
    return (
      <View style={styles.center}>
        <BaseText
          typography={Typography.bodyRegular.medium}
          color={theme.subtext}
          textAlign="center"
        >
          {message}
        </BaseText>
      </View>
    );
  }, [
    isQueryValid,
    isPending,
    isFetching,
    isError,
    results.length,
    query,
    styles.center,
    theme.subtext,
    t,
  ]);

  const renderFooter = useCallback(() => {
    if (!isFetchingNextPage) return null;
    return (
      <View style={styles.footer}>
        <ActivityIndicator size="small" color={theme.subtext} />
      </View>
    );
  }, [isFetchingNextPage, styles.footer, theme.subtext]);

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <CustomHeader
        title={t('messaging.search.title')}
        LeftComponent={
          <TouchableOpacity
            onPress={() => Navigation.pop()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <ArrowToLeft height={24} width={24} />
          </TouchableOpacity>
        }
      />
      <View style={styles.searchBar}>
        <PrimaryInput
          value={term}
          onChangeText={setTerm}
          placeholder={t('messaging.search.placeholder')}
          LeftComponent={SearchLightIcon}
          returnKeyType="search"
          clearButtonMode="while-editing"
          autoCorrect={false}
          autoFocus
        />
      </View>
      <FlatList
        data={results}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={renderFooter}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.4}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.listContent}
      />
    </SafeAreaView>
  );
};

const getStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    flex1: {
      flex: 1,
    },
    searchBar: {
      paddingTop: 8,
      paddingHorizontal: 16,
      paddingBottom: 8,
    },
    listContent: {
      flexGrow: 1,
      paddingHorizontal: 16,
    },
    resultItem: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.divider,
    },
    resultBody: {
      flex: 1,
      marginLeft: 12,
    },
    resultHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 4,
      gap: 8,
    },
    matchText: {
      fontWeight: '700',
      color: theme.primaryBlue,
    },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 60,
      paddingHorizontal: 24,
    },
    footer: {
      paddingVertical: 16,
      alignItems: 'center',
    },
  });

export default ConversationSearch;
