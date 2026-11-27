import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { toApiError } from '@/api/client';
import { visitorApi } from '@/api/services';
import { VisitorCard } from '@/components/cards';
import { VisitorQuickActions, visitorHasQuickAction } from '@/components/QuickActions';
import { Header, HeaderAdd } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/forms';
import { Button, ChipRow, EmptyState, ErrorState, LoadingState, Segmented } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi, useDebounced } from '@/hooks/useApi';
import { colors, spacing } from '@/theme';

const STATUSES = ['Pending', 'Approved', 'Checked In', 'Checked Out', 'Rejected'] as const;

/** Module 6 - visitor registrations (students) and gate / visitor desk (admins). */
export default function VisitorsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useFeedback();
  const isAdmin = user?.role === 'admin';
  const [scope, setScope] = useState<'' | 'today' | 'upcoming'>(isAdmin ? 'today' : '');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [looking, setLooking] = useState(false);
  const q = useDebounced(search);
  const newHref = isAdmin ? '/admin/visitor-form' : '/new-visitor';

  const { data, loading, error, refreshing, refresh, reload } = useApi(() => visitorApi.list({ scope: scope || undefined, status, search: q }), [scope, status, q]);

  // Gate desk: look up a visitor by the pass code shown on their phone
  const lookupPass = async () => {
    const code = search.trim().toUpperCase();
    if (!/^VIS-[A-Z0-9]{6}$/.test(code)) return toast('Enter a pass code like VIS-AB12CD', 'info');
    setLooking(true);
    try {
      const v = await visitorApi.byPass(code);
      router.push(`/visitor/${v._id}`);
    } catch (e) {
      toast(toApiError(e).message, 'error');
    } finally {
      setLooking(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Header
        title={isAdmin ? 'Visitor desk' : 'My visitors'}
        right={<HeaderAdd label="New" accessibilityLabel="Register a visitor" onPress={() => router.push(newHref)} />}
      />
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md, paddingBottom: spacing.md }}>
        <Segmented value={scope} onChange={setScope} options={[{ value: 'today', label: 'Today' }, { value: 'upcoming', label: 'Upcoming' }, { value: '', label: 'History' }]} />
        {isAdmin && (
          <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <TextField icon="search" placeholder="Name, phone or pass code" value={search} onChangeText={setSearch} autoCapitalize="characters" autoCorrect={false} onSubmitEditing={lookupPass} />
            </View>
            <Button title="Pass" icon="qr-code-outline" size="sm" full={false} onPress={lookupPass} loading={looking} style={{ minHeight: 50 }} />
          </View>
        )}
      </View>
      <View style={{ paddingBottom: spacing.sm }}>
        <ChipRow options={STATUSES} value={status as never} onChange={setStatus} />
      </View>
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(v) => v._id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl * 2 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
          renderItem={({ item }) => (
            <VisitorCard
              visitor={item}
              showHost={isAdmin}
              onPress={() => router.push(`/visitor/${item._id}`)}
              actions={isAdmin && visitorHasQuickAction(item) ? <VisitorQuickActions visitor={item} onDone={refresh} /> : undefined}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="id-card-outline"
              title={scope === 'today' ? 'No visitors today' : 'No visitors found'}
              message={isAdmin ? 'Registered visitors will appear here.' : 'Register friends, family or guests before they arrive on campus.'}
              action="Register a visitor"
              onAction={() => router.push(newHref)}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}
