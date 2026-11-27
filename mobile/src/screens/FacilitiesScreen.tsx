import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { facilityApi } from '@/api/services';
import { FACILITY_CATEGORIES } from '@/api/types';
import { FacilityCard } from '@/components/cards';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { PageTitle } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/forms';
import { Button, ChipRow, EmptyState, ErrorState, LoadingState } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useApi, useDebounced } from '@/hooks/useApi';
import { useResponsive } from '@/lib/layout';
import { colors, spacing } from '@/theme';

/** Module 1 - facility browsing (students) and management list (admins). */
export default function FacilitiesScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const params = useLocalSearchParams<{ category?: string }>();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(params.category ?? '');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const q = useDebounced(search);
  const { wide, desktop } = useResponsive();
  // Grid on tablet/desktop so photos keep a sensible aspect ratio
  const columns = desktop ? 3 : wide ? 2 : 1;

  const { data, loading, error, refreshing, refresh, reload } = useApi(
    () => facilityApi.list({ search: q, category, available: onlyAvailable || undefined }),
    [q, category, onlyAvailable],
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <PageTitle
        title={isAdmin ? 'Manage facilities' : 'Campus facilities'}
        subtitle={data ? `${data.length} ${data.length === 1 ? 'facility' : 'facilities'} · Northbridge University` : 'Northbridge University'}
        right={isAdmin ? <Button title="Add" icon="add" size="sm" full={false} onPress={() => router.push('/admin/facility-form')} /> : undefined}
      />
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.md }}>
        <TextField icon="search" placeholder="Search by name, code or building" value={search} onChangeText={setSearch} autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" />
      </View>
      <View style={{ paddingBottom: spacing.md }}>
        <ChipRow options={FACILITY_CATEGORIES} value={category} onChange={setCategory} />
      </View>
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, flexDirection: 'row' }}>
        <Button
          title={onlyAvailable ? 'Showing available only' : 'Show available only'}
          icon={onlyAvailable ? 'checkmark-circle' : 'ellipse-outline'}
          variant={onlyAvailable ? 'soft' : 'ghost'}
          size="sm"
          full={false}
          onPress={() => setOnlyAvailable((v) => !v)}
        />
      </View>

      {loading ? (
        <LoadingState label="Loading facilities…" />
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <FlatList
          key={columns}
          numColumns={columns}
          columnWrapperStyle={columns > 1 ? { gap: spacing.lg } : undefined}
          data={data ?? []}
          keyExtractor={(f) => f._id}
          contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.sm, gap: spacing.lg, paddingBottom: TAB_BAR_SPACE }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
          renderItem={({ item }) => (
            <View style={columns > 1 ? { flex: 1 / columns } : undefined}>
              <FacilityCard facility={item} onPress={() => router.push(`/facility/${item._id}`)} />
            </View>
          )}
          ListEmptyComponent={
            <EmptyState
              icon="business-outline"
              title={search || category ? 'No facilities found' : 'No facilities are currently available'}
              message={search || category ? 'Try a different search or category.' : isAdmin ? 'Add the first campus facility.' : 'Bookable spaces will appear here once they are added.'}
              action={isAdmin ? 'Add facility' : search || category ? 'Clear filters' : undefined}
              onAction={isAdmin ? () => router.push('/admin/facility-form') : () => { setSearch(''); setCategory(''); }}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}
