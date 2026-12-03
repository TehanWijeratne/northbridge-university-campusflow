import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { toApiError } from '@/api/client';
import { facilityApi } from '@/api/services';
import { FacilityImage } from '@/components/cards';
import { Footer } from '@/components/ui/Screen';
import { DateStrip } from '@/components/ui/forms';
import { Badge, Banner, Button, Card, Chip, ErrorState, InfoRow, LoadingState } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi } from '@/hooks/useApi';
import { formatMoney, formatTime, todayISO } from '@/lib/format';
import { colors, fonts, radius, spacing, type } from '@/theme';

export default function FacilityDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { confirm, toast } = useFeedback();
  const isAdmin = user?.role === 'admin';
  const [date, setDate] = useState(todayISO());
  const [deleting, setDeleting] = useState(false);

  const { data: facility, loading, error, reload } = useApi(() => facilityApi.get(id), [id]);
  const avail = useApi(() => facilityApi.availability(id, date), [id, date]);

  const remove = async () => {
    const { ok } = await confirm({ title: 'Delete facility?', message: `${facility?.name} will be permanently removed. This cannot be undone.`, confirmText: 'Delete', destructive: true });
    if (!ok) return;
    setDeleting(true);
    try {
      await facilityApi.remove(id);
      toast('Facility deleted');
      router.back();
    } catch (e) {
      toast(toApiError(e).message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <SafeAreaView style={styles.root}><LoadingState /></SafeAreaView>;
  if (error || !facility) return <SafeAreaView style={styles.root}><ErrorState message={error?.message ?? 'Not found'} onRetry={reload} /></SafeAreaView>;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxxl }} showsVerticalScrollIndicator={false}>
        <View style={{ height: 280 }}>
          <FacilityImage facility={facility} style={StyleSheet.absoluteFill} rounded={0} />
          <LinearGradient colors={['rgba(0,0,0,0.35)', 'transparent', 'rgba(15,34,61,0.75)']} style={StyleSheet.absoluteFill} />
          <SafeAreaView edges={['top']} style={styles.heroBar}>
            <Pressable onPress={() => router.back()} style={styles.roundBtn} accessibilityRole="button" accessibilityLabel="Go back">
              <Ionicons name="chevron-back" size={22} color={colors.text} />
            </Pressable>
            {isAdmin && (
              <Pressable onPress={() => router.push({ pathname: '/admin/facility-form', params: { id } })} style={styles.roundBtn} accessibilityRole="button" accessibilityLabel="Edit facility">
                <Ionicons name="create-outline" size={20} color={colors.text} />
              </Pressable>
            )}
          </SafeAreaView>
          <View style={styles.heroText}>
            <Badge label={facility.isAvailable ? 'Available' : 'Unavailable'} tone={facility.isAvailable ? 'success' : 'neutral'} style={{ backgroundColor: 'rgba(255,255,255,0.95)' }} />
            <Text style={styles.heroTitle}>{facility.name}</Text>
            <Text style={styles.heroSub}>{facility.category} · {facility.code}</Text>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.statRow}>
            <Stat icon="people" value={String(facility.capacity)} label="Capacity" />
            <Stat icon="time" value={`${facility.openingTime}–${facility.closingTime}`} label="Open hours" />
            <Stat icon="pricetag" value={facility.hourlyRate ? `${formatMoney(facility.hourlyRate)}/h` : 'Free'} label="Booking fee" />
          </View>

          {!facility.isAvailable && <Banner tone="warning" icon="construct-outline" text="This facility is temporarily unavailable for new bookings." />}

          {!!facility.description && (
            <View>
              <Text style={[type.h3, { marginBottom: 6 }]}>About</Text>
              <Text style={[type.body, { color: colors.textSecondary }]}>{facility.description}</Text>
            </View>
          )}

          <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
            <InfoRow icon="business-outline" label="Building" value={facility.building} />
            <InfoRow icon="location-outline" label="Location" value={facility.location} last />
          </Card>

          {facility.amenities.length > 0 && (
            <View>
              <Text style={[type.h3, { marginBottom: spacing.sm }]}>Amenities</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {facility.amenities.map((a) => <Chip key={a} label={a} icon="checkmark" />)}
              </View>
            </View>
          )}

          <View>
            <Text style={[type.h3, { marginBottom: spacing.sm }]}>Bookings by day</Text>
          </View>
        </View>
        <DateStrip value={date} onChange={setDate} />
        <View style={[styles.body, { paddingTop: spacing.md }]}>
          {avail.loading ? (
            <Text style={type.small}>Checking availability…</Text>
          ) : avail.data?.booked.length ? (
            <View style={{ gap: spacing.sm }}>
              {avail.data.booked.map((b) => (
                <View key={b._id} style={styles.slot}>
                  <Ionicons name="lock-closed" size={14} color={colors.danger} />
                  <Text style={[type.bodyMedium, { flex: 1 }]}>{formatTime(b.startTime)} – {formatTime(b.endTime)}</Text>
                  <Badge label={b.status === 'Approved' ? 'Booked' : 'On hold'} tone={b.status === 'Approved' ? 'danger' : 'warning'} />
                </View>
              ))}
              <Text style={type.caption}>All other times between {facility.openingTime} and {facility.closingTime} are free.</Text>
            </View>
          ) : (
            <Banner tone="success" icon="checkmark-circle" text={`No bookings yet — open ${facility.openingTime}–${facility.closingTime}.`} />
          )}
        </View>
      </ScrollView>

      <Footer>
        {isAdmin ? (
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button title="Delete" icon="trash-outline" variant="danger" onPress={remove} loading={deleting} style={{ flex: 1 }} />
            <Button title="Edit facility" icon="create-outline" onPress={() => router.push({ pathname: '/admin/facility-form', params: { id } })} style={{ flex: 2 }} />
          </View>
        ) : (
          <Button
            title={facility.isAvailable ? 'Book this facility' : 'Currently unavailable'}
            icon="calendar"
            disabled={!facility.isAvailable}
            onPress={() => router.push({ pathname: '/book', params: { facility: id, date } })}
          />
        )}
      </Footer>
    </View>
  );
}

function Stat({ icon, value, label }: { icon: 'people' | 'time' | 'pricetag'; value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <Text style={[type.h3, { fontSize: 13, marginTop: 4 }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={type.caption}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  heroBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  roundBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  heroText: { position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: spacing.xxxl + spacing.xl, gap: 6 },
  heroTitle: { color: '#fff', fontFamily: fonts.semibold, fontSize: 24, lineHeight: 30 },
  heroSub: { color: 'rgba(255,255,255,0.85)', fontFamily: fonts.regular, fontSize: 13 },
  body: { padding: spacing.lg, gap: spacing.lg },
  statRow: { flexDirection: 'row', gap: spacing.sm, marginTop: -spacing.xxxl, },
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', shadowColor: colors.primaryDark, shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  slot: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, padding: spacing.md, borderRadius: radius.md },
});
