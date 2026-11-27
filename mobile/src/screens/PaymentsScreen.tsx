import { useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { paymentApi } from '@/api/services';
import { PAYMENT_STATUSES, PAYMENT_TYPES } from '@/api/types';
import { PaymentRow } from '@/components/cards';
import { Header } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/forms';
import { Banner, Button, Card, ChipRow, EmptyState, ErrorState, IconButton, LoadingState } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useApi, useDebounced } from '@/hooks/useApi';
import { compactMoney, formatMoney } from '@/lib/format';
import { colors, fonts, radius, spacing, type } from '@/theme';
import { SafeAreaView } from 'react-native-safe-area-context';

/** Module 4 - payment history (students) and payment records management (admins). */
export default function PaymentsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [status, setStatus] = useState('');
  const [ptype, setPtype] = useState('');
  const [search, setSearch] = useState('');
  const q = useDebounced(search);

  const summary = useApi(() => paymentApi.summary(), []);
  const list = useApi(() => paymentApi.list({ status, type: ptype, search: q }), [status, ptype, q]);
  const s = summary.data;
  // Exact amounts for a student's own money; compact campus-wide totals for admins.
  const money = (n: number) => (isAdmin ? compactMoney(n) : formatMoney(n));

  const refresh = () => { summary.refresh(); list.refresh(); };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Header
        title={isAdmin ? 'Payment records' : 'Payments'}
        subtitle="Simulated · no real money"
        right={isAdmin ? <IconButton icon="add" label="New payment record" bg={colors.primary} color="#fff" onPress={() => router.push('/admin/payment-form')} /> : undefined}
      />
      <ScrollView
        contentContainerStyle={{ paddingBottom: spacing.xxxl * 2, gap: spacing.lg }}
        refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={refresh} tintColor={colors.primary} />}
        keyboardShouldPersistTaps="handled"
      >
        {/* Summary */}
        <View style={styles.px}>
          <View style={styles.summary}>
            <SummaryCell label={isAdmin ? 'Collected' : 'Paid'} value={s ? money(s.paid.total) : '—'} color={colors.success} />
            <View style={styles.divider} />
            <SummaryCell label="Outstanding" value={s ? money(s.outstanding) : '—'} color={colors.warning} />
            <View style={styles.divider} />
            <SummaryCell label="Overdue" value={s ? money(s.overdue.total) : '—'} color={colors.danger} />
          </View>
        </View>

        {isAdmin && s && s.collectedByType.length > 0 && (
          <View style={styles.px}>
            <Card>
              <Text style={[type.h3, { marginBottom: spacing.md }]}>Collected by type</Text>
              {s.collectedByType.map((t) => {
                const pct = s.paid.total ? t.total / s.paid.total : 0;
                return (
                  <View key={t.type} style={{ marginBottom: spacing.md }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={type.smallMedium}>{t.type}</Text>
                      <Text style={type.smallMedium}>{formatMoney(t.total)}</Text>
                    </View>
                    <View style={styles.barTrack}><View style={[styles.barFill, { width: `${Math.max(3, pct * 100)}%` }]} /></View>
                  </View>
                );
              })}
            </Card>
          </View>
        )}

        {!isAdmin && s && s.overdue.count > 0 && (
          <Banner style={{ marginHorizontal: spacing.lg }} tone="danger" icon="alert-circle" text={s.overdue.count === 1 ? 'You have 1 overdue payment. Settle it to avoid a hold on your account.' : `You have ${s.overdue.count} overdue payments. Settle them to avoid a hold on your account.`} />
        )}

        {isAdmin && (
          <View style={styles.px}>
            <TextField icon="search" placeholder="Search reference or description" value={search} onChangeText={setSearch} autoCorrect={false} />
          </View>
        )}
        <ChipRow options={PAYMENT_STATUSES} value={status} onChange={setStatus} />
        {isAdmin && <ChipRow options={PAYMENT_TYPES} value={ptype} onChange={setPtype} allLabel="All types" />}

        <View style={[styles.px, { gap: spacing.md }]}>
          {list.loading ? (
            <LoadingState />
          ) : list.error ? (
            <ErrorState message={list.error.message} onRetry={list.reload} />
          ) : (list.data ?? []).length === 0 ? (
            <EmptyState
              icon="wallet-outline"
              title="No payments here"
              message={status || ptype || q ? 'Try a different filter.' : isAdmin ? 'Create the first payment record.' : 'Fees and charges will appear here.'}
              action={isAdmin ? 'New record' : undefined}
              onAction={() => router.push('/admin/payment-form')}
            />
          ) : (
            (list.data ?? []).map((p) => <PaymentRow key={p._id} payment={p} showStudent={isAdmin} onPress={() => router.push(`/payment/${p._id}`)} />)
          )}
        </View>
        {isAdmin && (list.data?.length ?? 0) > 0 && (
          <View style={styles.px}><Button title="New payment record" icon="add" variant="soft" onPress={() => router.push('/admin/payment-form')} /></View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryCell({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ fontFamily: fonts.bold, fontSize: 18, color }} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={type.caption}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  px: { paddingHorizontal: spacing.lg },
  summary: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.lg, paddingVertical: spacing.lg, alignItems: 'center' },
  divider: { width: 1, height: 32, backgroundColor: colors.border },
  barTrack: { height: 8, borderRadius: 4, backgroundColor: colors.primarySoft, marginTop: 6, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4, backgroundColor: colors.primary },
});
