import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { complaintApi } from '@/api/services';
import { COMPLAINT_STATUSES } from '@/api/types';
import { ComplaintCard } from '@/components/cards';
import { Header } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/forms';
import { ChipRow, EmptyState, ErrorState, IconButton, LoadingState, Segmented } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useApi, useDebounced } from '@/hooks/useApi';
import { colors, spacing } from '@/theme';

/** Module 5 - a student's requests, or the admin's maintenance & complaints queue. */
export default function RequestsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [kind, setKind] = useState<'' | 'Maintenance' | 'Complaint'>('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const { data, loading, error, refreshing, refresh, reload } = useApi(
    () => complaintApi.list({ type: kind, status, priority, search: q }),
    [kind, status, priority, q],
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Header
        title={isAdmin ? 'Maintenance & complaints' : 'My requests'}
        right={!isAdmin ? <IconButton icon="add" label="New request" bg={colors.primary} color="#fff" onPress={() => router.push('/new-request')} /> : undefined}
      />
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md, paddingBottom: spacing.md }}>
        <Segmented value={kind} onChange={setKind} options={[{ value: '', label: 'All' }, { value: 'Maintenance', label: 'Maintenance' }, { value: 'Complaint', label: 'Complaints' }]} />
        {isAdmin && <TextField icon="search" placeholder="Search title or ticket number" value={search} onChangeText={setSearch} autoCorrect={false} />}
      </View>
      <View style={{ gap: spacing.sm, paddingBottom: spacing.sm }}>
        <ChipRow options={COMPLAINT_STATUSES} value={status as never} onChange={setStatus} />
        {isAdmin && <ChipRow options={['High', 'Medium', 'Low']} value={priority as never} onChange={setPriority} allLabel="Any priority" />}
      </View>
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
            <EmptyState
              icon="construct-outline"
              title={isAdmin ? 'Nothing in the queue' : 'No requests yet'}
              message={isAdmin ? 'No requests match these filters.' : 'Spotted something broken or have a concern? Let us know.'}
              action={!isAdmin ? 'Report an issue' : undefined}
              onAction={() => router.push('/new-request')}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}
