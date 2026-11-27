import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { newsApi } from '@/api/services';
import type { NewsType } from '@/api/types';
import { NewsCard } from '@/components/news';
import { Header } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/forms';
import { Button, EmptyState, ErrorState, LoadingState, Segmented } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useApi, useDebounced } from '@/hooks/useApi';
import { useResponsive } from '@/lib/layout';
import { colors, spacing } from '@/theme';

/** Module 7 - News & Events feed (students) and management list (admins, including drafts). */
export default function NewsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const { wide } = useResponsive();
  const [tab, setTab] = useState<NewsType>('News');
  const [eventScope, setEventScope] = useState<'upcoming' | 'past'>('upcoming');
  const [search, setSearch] = useState('');
  const q = useDebounced(search);

  const { data, loading, error, refreshing, refresh, reload } = useApi(
    () => newsApi.list({ type: tab, scope: tab === 'Event' ? eventScope : undefined, search: q }),
    [tab, eventScope, q],
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Header
        title="News & Events"
        right={isAdmin ? <Button title="New" icon="add" size="sm" full={false} onPress={() => router.push(`/admin/news-form?type=${tab}`)} /> : undefined}
      />
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md, paddingBottom: spacing.md }}>
        <Segmented value={tab} onChange={setTab} options={[{ value: 'News', label: 'News' }, { value: 'Event', label: 'Events' }]} />
        <TextField icon="search" placeholder={tab === 'News' ? 'Search news' : 'Search events or places'} value={search} onChangeText={setSearch} autoCorrect={false} />
        {tab === 'Event' && (
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button title="Upcoming" size="sm" full={false} variant={eventScope === 'upcoming' ? 'soft' : 'ghost'} onPress={() => setEventScope('upcoming')} />
            <Button title="Past" size="sm" full={false} variant={eventScope === 'past' ? 'soft' : 'ghost'} onPress={() => setEventScope('past')} />
          </View>
        )}
      </View>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <FlatList
          key={wide ? 'grid' : 'list'}
          numColumns={wide ? 2 : 1}
          columnWrapperStyle={wide ? { gap: spacing.md } : undefined}
          data={data ?? []}
          keyExtractor={(n) => n._id}
          contentContainerStyle={{ padding: spacing.lg, paddingTop: 0, gap: spacing.md, paddingBottom: spacing.xxxl * 2 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
          renderItem={({ item }) => (
            <View style={wide ? { flex: 1 / 2 } : undefined}>
              <NewsCard item={item} admin={isAdmin} onPress={() => router.push(`/news/${item._id}`)} />
            </View>
          )}
          ListEmptyComponent={
            <EmptyState
              icon={tab === 'News' ? 'newspaper-outline' : 'calendar-outline'}
              title={tab === 'News' ? 'No announcements available' : eventScope === 'upcoming' ? 'No upcoming events at the moment' : 'No past events'}
              message={search ? 'Try a different search.' : isAdmin ? 'Publish the first post for students.' : 'New posts will appear here.'}
              action={isAdmin ? `New ${tab === 'News' ? 'post' : 'event'}` : undefined}
              onAction={isAdmin ? () => router.push(`/admin/news-form?type=${tab}`) : undefined}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}
