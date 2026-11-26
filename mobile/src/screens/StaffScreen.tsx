import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { staffApi } from '@/api/services';
import { DEPARTMENTS } from '@/api/types';
import { StaffRow } from '@/components/cards';
import { Header } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/forms';
import { ChipRow, EmptyState, ErrorState, IconButton, LoadingState } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useApi, useDebounced } from '@/hooks/useApi';
import { colors, spacing } from '@/theme';

/** Module 3 - staff directory (students, read-only) and staff management (admins). */
export default function StaffScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const q = useDebounced(search);
  const { data, loading, error, refreshing, refresh, reload } = useApi(
    () => staffApi.list({ search: q, department, active: isAdmin ? undefined : true }),
    [q, department],
  );
  const depts = useApi(() => staffApi.departments(), []);
  const counts = Object.fromEntries((depts.data ?? []).map((d) => [d.name, d.count]));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Header
        title={isAdmin ? 'Staff management' : 'Staff directory'}
        subtitle={data ? `${data.length} staff member${data.length === 1 ? '' : 's'}` : undefined}
        right={isAdmin ? <IconButton icon="add" label="Add staff member" bg={colors.primary} color="#fff" onPress={() => router.push('/admin/staff-form')} /> : undefined}
      />
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.md }}>
        <TextField icon="search" placeholder="Search name, role, email or staff ID" value={search} onChangeText={setSearch} autoCorrect={false} />
      </View>
      <View style={{ paddingBottom: spacing.sm }}>
        <ChipRow options={DEPARTMENTS} value={department} onChange={setDepartment} counts={counts} allLabel="All departments" />
      </View>
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(s) => s._id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl * 2 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
          renderItem={({ item }) => <StaffRow staff={item} onPress={() => router.push(`/staff/${item._id}`)} />}
          ListEmptyComponent={
            <EmptyState
              icon="people-outline"
              title="No staff found"
              message={search || department ? 'Try another search or department.' : undefined}
              action={isAdmin ? 'Add staff member' : undefined}
              onAction={() => router.push('/admin/staff-form')}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}
