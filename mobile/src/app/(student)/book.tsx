
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { toApiError } from '@/api/client';
import { facilityApi, reservationApi } from '@/api/services';
import type { Facility, Reservation } from '@/api/types';
import { FacilityImage } from '@/components/cards';
import { Footer, Header, Screen } from '@/components/ui/Screen';
import { DateField, DateStrip, FormSection, TextField } from '@/components/ui/forms';
import { Banner, Button, Card, Chip, ErrorState, Label, LoadingState } from '@/components/ui/primitives';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi } from '@/hooks/useApi';
import { formatDate, formatMoney, formatTime, hhmm, minutes, todayISO } from '@/lib/format';
import { colors, fonts, radius, spacing, type } from '@/theme';

const STEP = 30; // booking granularity in minutes
const DURATIONS = [30, 60, 90, 120, 180, 240];

/**
 * Module 2 - create (or edit a pending) reservation.
 * Booked slots come from the API so conflicts are visible before submitting; the server
 * still performs the authoritative conflict check.
 */
export default function BookFacility() {
  const params = useLocalSearchParams<{ facility: string; date?: string; edit?: string }>();
  const existing = useApi(() => (params.edit ? reservationApi.get(params.edit) : Promise.resolve(null)), [params.edit]);
  const facilityId = params.facility ?? existing.data?.facility._id;
  const facilityQ = useApi(() => (facilityId ? facilityApi.get(facilityId) : Promise.resolve(null)), [facilityId]);

  if (facilityQ.loading || existing.loading) return <Screen header={<Header title="New booking" />}><LoadingState /></Screen>;
  if (!facilityQ.data) return <Screen header={<Header title="New booking" />}><ErrorState message={facilityQ.error?.message ?? 'Facility not found'} onRetry={facilityQ.reload} /></Screen>;
  return <BookingForm key={existing.data?._id ?? 'new'} facility={facilityQ.data} existing={existing.data} initialDate={params.date} />;
}

function BookingForm({ facility, existing, initialDate }: { facility: Facility; existing: Reservation | null; initialDate?: string }) {
  const router = useRouter();
  const { toast } = useFeedback();
  const editing = !!existing;
  const facilityId = facility._id;
  const editId = existing?._id;

  // State is initialised once from the reservation being edited (if any)
  const [date, setDate] = useState(existing?.date ?? (initialDate && initialDate >= todayISO() ? initialDate : todayISO()));
  const [pickedStart, setStart] = useState<number | null>(existing ? minutes(existing.startTime) : null);
  const [pickedDuration, setDuration] = useState(existing ? minutes(existing.endTime) - minutes(existing.startTime) : 60);
  const [purpose, setPurpose] = useState(existing?.purpose ?? '');
  const [attendees, setAttendees] = useState(existing ? String(existing.attendees) : '1');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const avail = useApi(() => facilityApi.availability(facilityId, date), [facilityId, date]);
  // When editing, our own booking should not block us
  const booked = useMemo(
    () => (avail.data?.booked ?? []).filter((b) => b._id !== editId).map((b) => ({ s: minutes(b.startTime), e: minutes(b.endTime) })),
    [avail.data, editId],
  );

  const slots = useMemo(() => {
    const open = minutes(facility.openingTime);
    const close = minutes(facility.closingTime);
    const now = new Date();
    const nowMin = date === todayISO() ? now.getHours() * 60 + now.getMinutes() : -1;
    const out: { t: number; disabled: boolean }[] = [];
    for (let t = open; t + STEP <= close; t += STEP) {
      const taken = booked.some((b) => t >= b.s && t < b.e);
      out.push({ t, disabled: taken || t <= nowMin });
    }
    return out;
  }, [facility, booked, date]);

  // Derived (not stored): a picked start that is no longer free on the chosen day is ignored.
  const start = pickedStart !== null && slots.some((s) => s.t === pickedStart && !s.disabled) ? pickedStart : null;

  // Longest duration available from the chosen start (until the next booking or closing time)
  const maxDuration = useMemo(() => {
    if (start === null) return 0;
    const nextBooking = Math.min(...booked.filter((b) => b.s >= start + 1).map((b) => b.s), minutes(facility.closingTime));
    return nextBooking - start;
  }, [start, booked, facility]);

  // Clamp the chosen duration to what fits before the next booking / closing time
  const duration = pickedDuration <= maxDuration ? pickedDuration : DURATIONS.filter((d) => d <= maxDuration).pop() ?? Math.min(STEP, maxDuration);

  const submit = async () => {
    const errs: Record<string, string> = {};
    if (start === null) errs.startTime = 'Choose a start time';
    if (purpose.trim().length < 3) errs.purpose = 'Describe the purpose of your booking';
    const n = Number(attendees);
    if (!Number.isInteger(n) || n < 1) errs.attendees = 'Enter the number of people';
    else if (n > facility.capacity) errs.attendees = `Maximum capacity is ${facility.capacity}`;
    setErrors(errs);
    setFormError('');
    if (Object.keys(errs).length || start === null) return;

    const body = { facility: facilityId, date, startTime: hhmm(start), endTime: hhmm(start + duration), purpose: purpose.trim(), attendees: n };
    setSaving(true);
    try {
      const r = editId ? await reservationApi.update(editId, body) : await reservationApi.create(body);
      toast(editing ? 'Reservation updated' : 'Request sent — we’ll notify you once it’s reviewed');
      router.replace(`/reservation/${r._id}`);
    } catch (e) {
      const err = toApiError(e);
      setFormError(err.message);
      setErrors(err.fields);
      if (err.status === 409) avail.reload(); // someone else just took the slot - refresh
    } finally {
      setSaving(false);
    }
  };

  const cost = facility.hourlyRate * (duration / 60);

  return (
    <Screen
      header={<Header title={editing ? 'Edit booking' : 'New booking'} subtitle={facility.name} />}
      edges={['top']}
      contentStyle={{ paddingHorizontal: 0 }}
      footer={
        <Footer>
          {start !== null && (
            <View style={styles.summary}>
              <Text style={type.small}>{formatDate(date, { weekday: true })} · {formatTime(hhmm(start))}–{formatTime(hhmm(start + duration))}</Text>
              <Text style={[type.h3, { color: cost ? colors.primary : colors.success }]}>{cost ? formatMoney(cost) : 'Free'}</Text>
            </View>
          )}
          <Button title={editing ? 'Save changes' : 'Request booking'} icon="paper-plane-outline" onPress={submit} loading={saving} />
        </Footer>
      }
    >
      <View style={styles.px}>
        <Card style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
          <FacilityImage facility={facility} style={{ width: 56, height: 56 }} rounded={12} />
          <View style={{ flex: 1 }}>
            <Text style={type.h3}>{facility.name}</Text>
            <Text style={type.small}>{facility.building} · up to {facility.capacity} people</Text>
            <Text style={type.caption}>Open {facility.openingTime}–{facility.closingTime}</Text>
          </View>
        </Card>
      </View>

      {!!formError && <Banner tone="danger" icon="alert-circle" text={formError} style={{ marginHorizontal: spacing.lg }} />}

      <View>
        <Label style={styles.px}>1. Pick a day</Label>
        <DateStrip value={date} onChange={setDate} />
        <View style={[styles.px, { marginTop: spacing.sm }]}>
          <DateField value={date} onChange={setDate} minDate={todayISO()} hint="Or choose any later date" error={errors.date} />
        </View>
      </View>

      <View style={styles.px}>
        <Label>2. Start time</Label>
        {avail.loading ? (
          <Text style={type.small}>Checking availability…</Text>
        ) : slots.every((s) => s.disabled) ? (
          <Banner tone="warning" icon="calendar-clear-outline" text="No free times left on this day. Try another date." />
        ) : (
          <View style={styles.slotGrid}>
            {slots.map(({ t, disabled }) => {
              const selected = start === t;
              return (
                <Pressable
                  key={t}
                  disabled={disabled}
                  onPress={() => { setStart(t); setErrors((e) => ({ ...e, startTime: '' })); }}
                  accessibilityRole="button"
                  accessibilityState={{ selected, disabled }}
                  accessibilityLabel={`${formatTime(hhmm(t))}${disabled ? ', unavailable' : ''}`}
                  style={[styles.slot, selected && styles.slotSelected, disabled && styles.slotDisabled]}
                >
                  <Text style={[styles.slotText, selected && { color: '#fff' }, disabled && styles.slotTextDisabled]}>{formatTime(hhmm(t))}</Text>
                </Pressable>
              );
            })}
          </View>
        )}
        {!!errors.startTime && <Text style={styles.err}>{errors.startTime}</Text>}
        <View style={styles.legend}>
          <Legend color={colors.surface} border={colors.border} label="Free" />
          <Legend color={colors.primary} label="Selected" />
          <Legend color={colors.neutralSoft} label="Booked / past" />
        </View>
      </View>

      {start !== null && (
        <View style={styles.px}>
          <Label>3. Duration</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {DURATIONS.filter((d) => d <= maxDuration).map((d) => (
              <Chip key={d} label={d < 60 ? `${d} min` : d % 60 ? `${Math.floor(d / 60)}½ h` : `${d / 60} h`} selected={duration === d} onPress={() => setDuration(d)} />
            ))}
          </View>
          <Text style={[type.caption, { marginTop: 6 }]}>Ends at {formatTime(hhmm(start + duration))}</Text>
        </View>
      )}

      <View style={styles.px}>
        <FormSection title="4. Details">
          <TextField label="Purpose" required icon="create-outline" placeholder="e.g. SE2020 group project meeting" value={purpose} onChangeText={setPurpose} error={errors.purpose} maxLength={300} />
          <TextField label="Number of people" required icon="people-outline" keyboardType="number-pad" value={attendees} onChangeText={setAttendees} error={errors.attendees} hint={`Capacity: ${facility.capacity}`} />
          {facility.hourlyRate > 0 && (
            <Banner tone="accent" icon="pricetag-outline" text={`This facility costs ${formatMoney(facility.hourlyRate)} per hour. A payment record is created once your booking is approved.`} />
          )}
        </FormSection>
      </View>
    </Screen>
  );
}

function Legend({ color, border, label }: { color: string; border?: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: color, borderWidth: border ? 1 : 0, borderColor: border }} />
      <Text style={type.caption}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  px: { paddingHorizontal: spacing.lg },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  slot: { width: '23%', flexGrow: 1, maxWidth: '24%', height: 42, borderRadius: radius.sm + 2, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  slotSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotDisabled: { backgroundColor: colors.neutralSoft, borderColor: colors.neutralSoft },
  slotText: { fontFamily: fonts.medium, fontSize: 12, color: colors.text },
  slotTextDisabled: { color: colors.textMuted, textDecorationLine: 'line-through' },
  legend: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.md },
  err: { fontFamily: fonts.medium, fontSize: 12, color: colors.danger, marginTop: 6 },
  summary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
