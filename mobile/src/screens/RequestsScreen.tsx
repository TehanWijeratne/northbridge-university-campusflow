import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { complaintApi } from '@/api/services';
import { COMPLAINT_STATUSES } from '@/api/types';
import { ComplaintCard } from '@/components/cards';
import { Header, HeaderAdd } from '@/components/ui/Screen';
import { FilterButton, TextField, type FilterGroup } from '@/components/ui/forms';
import { ChipRow, EmptyState, ErrorState, LoadingState } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useApi, useDebounced } from '@/hooks/useApi';
import { colors, spacing } from '@/theme';

/**
 * Module 5 - a student's requests, or the admin's maintenance & complaints queue.
 * Status stays one tap away in the chip row; type (and priority for admins) live in the Filters sheet,
 * so the list starts near the top of the screen.
 */
export default function RequestsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [kind, setKind] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const { data, loading, error, refreshing, refresh, reload } = useApi(
    () => complaintApi.list({ type: kind as '' | 'Maintenance' | 'Complaint', status, priority, search: q }),
    [kind, status, priority, q],
  );

  const filters: FilterGroup[] = [
    { label: 'Type', value: kind, onChange: setKind, anyLabel: 'All types', options: [{ value: 'Maintenance', label: 'Maintenance' }, { value: 'Complaint', label: 'Complaints' }] },
    ...(isAdmin ? [{ label: 'Priority', value: priority, onChange: setPriority, anyLabel: 'Any priority', options: ['High', 'Medium', 'Low'] }] : []),
  ];
  const filtered = !!(kind || status || priority || q);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Header
        title={isAdmin ? 'Requests' : 'My requests'}
        subtitle={isAdmin ? 'Maintenance & complaints' : undefined}
        right={!isAdmin ? <HeaderAdd label="New" accessibilityLabel="Report an issue" onPress={() => router.push('/new-request')} /> : undefined}
      />
      {isAdmin && (
        <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
          <TextField icon="search" placeholder="Search title or ticket number" value={search} onChangeText={setSearch} autoCorrect={false} />
        </View>
      )}
      <ChipRow options={COMPLAINT_STATUSES} value={status as never} onChange={setStatus} leading={<FilterButton groups={filters} />} style={{ paddingBottom: spacing.sm }} />
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(c) => c._id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl * 2 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
          renderItem={({ item }) => <ComplaintCard complaint={item} showUser={isAdmin} onPress={() => router.push(`/request/${item._id}`)} />}
          ListEmptyComponent={
            filtered ? (
              <EmptyState
                icon="funnel-outline"
                title="No matching requests"
                message="Try another status or clear the filters."
                action="Clear filters"
                onAction={() => { setKind(''); setStatus(''); setPriority(''); setSearch(''); }}
              />
            ) : (
              <EmptyState
                icon="construct-outline"
                title={isAdmin ? 'Nothing in the queue' : 'No requests yet'}
                message={isAdmin ? 'New maintenance reports and complaints will appear here.' : 'Spotted something broken or have a concern? Let us know.'}
                action={!isAdmin ? 'Report an issue' : undefined}
                onAction={() => router.push('/new-request')}
              />
            )
          }
        />
      )}
    </SafeAreaView>
  );
}
