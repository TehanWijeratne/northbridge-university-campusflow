import { useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { toApiError } from '@/api/client';
import { userApi } from '@/api/services';
import { Header } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/forms';
import { Avatar, Badge, Button, Card, EmptyState, ErrorState, LoadingState } from '@/components/ui/primitives';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi, useDebounced } from '@/hooks/useApi';
import { colors, spacing, type } from '@/theme';

/** Admin: browse student accounts and activate / deactivate them. */
export default function Students() {
  const { toast, confirm } = useFeedback();
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const { data, setData, loading, error, refreshing, refresh, reload } = useApi(() => userApi.list({ role: 'student', search: q }), [q]);

  const toggle = async (id: string, name: string, isActive: boolean) => {
    if (isActive) {
      const { ok } = await confirm({ title: `Deactivate ${name}?`, message: 'They will be signed out and unable to sign in until reactivated.', confirmText: 'Deactivate', destructive: true });
      if (!ok) return;
    }
    try {
      const u = await userApi.setStatus(id, !isActive);
      setData((list) => list?.map((x) => (x._id === id ? u : x)) ?? null);
      toast(u.isActive ? 'Account activated' : 'Account deactivated');
    } catch (e) {
      toast(toApiError(e).message, 'error');
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Header title="Students" subtitle={data ? `${data.length} accounts` : undefined} />
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.md }}>
        <TextField icon="search" placeholder="Search name, email or student ID" value={search} onChangeText={setSearch} autoCorrect={false} />
      </View>
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(u) => u._id}
          contentContainerStyle={{ padding: spacing.lg, paddingTop: 0, gap: spacing.md, paddingBottom: spacing.xxxl }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
          ListEmptyComponent={<EmptyState icon="school-outline" title="No students found" />}
          renderItem={({ item: u }) => (
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <Avatar name={u.name} uri={u.avatar?.url} size={46} />
              <View style={{ flex: 1 }}>
                <Text style={type.h3} numberOfLines={1}>{u.name}</Text>
                <Text style={type.small} numberOfLines={1}>{u.studentId} · {u.faculty || 'No faculty'}</Text>
                <Text style={type.caption} numberOfLines={1}>{u.email}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <Badge label={u.isActive ? 'Active' : 'Inactive'} tone={u.isActive ? 'success' : 'neutral'} />
                <Button title={u.isActive ? 'Deactivate' : 'Activate'} size="sm" variant={u.isActive ? 'ghost' : 'soft'} full={false} onPress={() => toggle(u._id, u.name, u.isActive)} />
              </View>
            </Card>
          )}
        />
      )}
    </SafeAreaView>
  );
}
