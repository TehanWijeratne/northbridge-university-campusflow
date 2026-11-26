import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { toApiError } from '@/api/client';
import { paymentApi } from '@/api/services';
import { Footer, Header, Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/forms';
import { Badge, Banner, Button, Card, Chip, ErrorState, InfoRow, LoadingState } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi } from '@/hooks/useApi';
import { formatDate, formatDateTime, formatMoney } from '@/lib/format';
import { colors, fonts, radius, spacing, type } from '@/theme';

export default function PaymentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { toast, confirm } = useFeedback();
  const isAdmin = user?.role === 'admin';
  const { data: p, setData, loading, error, reload } = useApi(() => paymentApi.get(id), [id]);
  const [checkout, setCheckout] = useState(false);
  const [method, setMethod] = useState<'Card' | 'Bank Transfer'>('Card');
  const [busy, setBusy] = useState(false);

  if (loading) return <Screen header={<Header title="Payment" />}><LoadingState /></Screen>;
  if (error || !p) return <Screen header={<Header title="Payment" />}><ErrorState message={error?.message ?? 'Not found'} onRetry={reload} /></Screen>;

  const due = p.status === 'Pending' || p.status === 'Overdue';

  const pay = async () => {
    setBusy(true);
    try {
      setData(await paymentApi.pay(id, method));
      setCheckout(false);
      toast('Payment successful (simulated)');
    } catch (e) {
      toast(toApiError(e).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const { ok } = await confirm({ title: 'Delete payment record?', message: `${p.reference} will be permanently removed.`, confirmText: 'Delete', destructive: true });
    if (!ok) return;
    try {
      await paymentApi.remove(id);
      toast('Payment deleted');
      router.back();
    } catch (e) {
      toast(toApiError(e).message, 'error');
    }
  };

  const footer = isAdmin ? (
    <Footer>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button title="Delete" icon="trash-outline" variant="danger" onPress={remove} style={{ flex: 1 }} />
        <Button title="Edit record" icon="create-outline" onPress={() => router.push({ pathname: '/admin/payment-form', params: { id } })} style={{ flex: 2 }} />
      </View>
    </Footer>
  ) : due ? (
    <Footer><Button title={`Pay ${formatMoney(p.amount, p.currency)}`} icon="card-outline" variant="accent" onPress={() => setCheckout(true)} /></Footer>
  ) : null;

  return (
    <Screen header={<Header title="Payment" subtitle={p.reference} />} footer={footer}>
      <Card style={{ alignItems: 'center', gap: 6, paddingVertical: spacing.xxl }}>
        <View style={[styles.icon, { backgroundColor: p.status === 'Paid' ? colors.successSoft : p.status === 'Overdue' ? colors.dangerSoft : colors.primarySoft }]}>
          <Ionicons name={p.status === 'Paid' ? 'checkmark-done' : p.status === 'Refunded' ? 'return-down-back' : 'receipt-outline'} size={28} color={p.status === 'Paid' ? colors.success : p.status === 'Overdue' ? colors.danger : colors.primary} />
        </View>
        <Text style={styles.amount}>{formatMoney(p.amount, p.currency)}</Text>
        <Text style={[type.small, { textAlign: 'center' }]}>{p.description}</Text>
        <Badge label={p.status} style={{ alignSelf: 'center', marginTop: 4 }} />
      </Card>

      {p.status === 'Overdue' && !isAdmin && <Banner tone="danger" icon="alert-circle" text="This payment is overdue. Please pay as soon as possible." />}

      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <InfoRow icon="pricetag-outline" label="Type" value={p.type} />
        <InfoRow icon="person-outline" label="Student" value={`${p.student.name}${p.student.studentId ? ` · ${p.student.studentId}` : ''}`} />
        <InfoRow icon="calendar-outline" label="Due date" value={formatDate(p.dueDate, { year: true })} />
        <InfoRow icon="checkmark-circle-outline" label="Paid on" value={p.paidAt ? formatDateTime(p.paidAt) : null} />
        <InfoRow icon="card-outline" label="Method" value={p.method} />
        <InfoRow icon="business-outline" label="Linked booking" value={p.reservation ? `${p.reservation.reference} · ${formatDate(p.reservation.date)}` : null} />
        <InfoRow icon="document-text-outline" label="Notes" value={p.notes || null} last />
      </Card>

      <Text style={[type.caption, { textAlign: 'center' }]}>CampusFlow payments are simulated for demonstration. No real money is transferred.</Text>

      <Sheet visible={checkout} onClose={() => setCheckout(false)} title="Checkout">
        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.lg }}>
          <Banner tone="info" icon="flask-outline" text="Demo checkout — no card details are collected and nothing is charged." />
          <View style={styles.checkoutRow}>
            <Text style={type.body}>{p.description}</Text>
            <Text style={type.h2}>{formatMoney(p.amount, p.currency)}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Chip label="Card" icon="card-outline" selected={method === 'Card'} onPress={() => setMethod('Card')} />
            <Chip label="Bank transfer" icon="business-outline" selected={method === 'Bank Transfer'} onPress={() => setMethod('Bank Transfer')} />
          </View>
          <Button title="Confirm payment" icon="lock-closed" onPress={pay} loading={busy} />
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  amount: { fontFamily: fonts.bold, fontSize: 32, color: colors.text },
  checkoutRow: { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.lg, gap: 4 },
});
