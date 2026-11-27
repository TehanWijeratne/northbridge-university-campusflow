import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { Complaint, Facility, Payment, Reservation, Staff, Visitor } from '@/api/types';
import { formatDate, formatMoney, formatTime, relativeDay, timeAgo } from '@/lib/format';
import { colors, fonts, gradients, radius, shadow, spacing, type } from '@/theme';
import { Avatar, Badge, Card, type IconName } from './ui/primitives';

export const categoryIcon: Record<string, IconName> = {
  Library: 'library-outline',
  Laboratory: 'flask-outline',
  'Lecture Hall': 'school-outline',
  Sports: 'basketball-outline',
  Auditorium: 'mic-outline',
  Cafeteria: 'cafe-outline',
  'Meeting Room': 'people-outline',
  'Study Space': 'book-outline',
};

/** Facility photo, or a branded gradient + category icon when no photo has been uploaded. */
export function FacilityImage({ facility, style, rounded = radius.lg }: { facility: Pick<Facility, 'image' | 'category' | 'name'>; style?: StyleProp<ViewStyle>; rounded?: number }) {
  if (facility.image?.url) {
    return (
      <View style={[{ borderRadius: rounded, overflow: 'hidden', backgroundColor: colors.primarySoft }, style]}>
        <Image source={{ uri: facility.image.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} accessibilityLabel={facility.name} />
      </View>
    );
  }
  return (
    <LinearGradient colors={gradients.welcome} style={[{ borderRadius: rounded, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Ionicons name={categoryIcon[facility.category] ?? 'business-outline'} size={32} color="rgba(255,255,255,0.85)" />
    </LinearGradient>
  );
}

/** Large card for facility lists. */
export function FacilityCard({ facility, onPress }: { facility: Facility; onPress: () => void }) {
  return (
    <Card onPress={onPress} padded={false} style={{ overflow: 'hidden' }}>
      <FacilityImage facility={facility} style={{ height: 150 }} rounded={0} />
      <View style={styles.facilityOverlay}>
        <Badge label={facility.isAvailable ? 'Available' : 'Unavailable'} tone={facility.isAvailable ? 'success' : 'neutral'} style={{ backgroundColor: 'rgba(255,255,255,0.95)' }} />
      </View>
      <View style={{ padding: spacing.lg, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Text style={[type.h3, { flex: 1 }]} numberOfLines={1}>{facility.name}</Text>
          {facility.hourlyRate > 0 ? (
            <Text style={[type.smallMedium, { color: colors.primary }]}>{formatMoney(facility.hourlyRate)}/h</Text>
          ) : (
            <Text style={[type.smallMedium, { color: colors.success }]}>Free</Text>
          )}
        </View>
        <View style={styles.metaRow}>
          <Meta icon="location-outline" text={facility.building} />
          <Meta icon="people-outline" text={`${facility.capacity}`} />
          <Meta icon="time-outline" text={`${facility.openingTime}–${facility.closingTime}`} />
        </View>
      </View>
    </Card>
  );
}

/** Compact horizontal card (home screen carousel, like the "Events" cards in the reference). */
export function FacilityMiniCard({ facility, onPress }: { facility: Facility; onPress: () => void }) {
  return (
    <Card onPress={onPress} padded={false} style={{ width: 210, overflow: 'hidden' }}>
      <FacilityImage facility={facility} style={{ height: 104 }} rounded={0} />
      <View style={{ padding: spacing.md }}>
        <Text style={type.h3} numberOfLines={1}>{facility.name}</Text>
        <Text style={type.small} numberOfLines={1}>{facility.category} · {facility.building}</Text>
      </View>
    </Card>
  );
}

export function Meta({ icon, text, color = colors.textSecondary }: { icon: IconName; text: string; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Ionicons name={icon} size={14} color={colors.textMuted} />
      <Text style={[type.small, { color }]} numberOfLines={1}>{text}</Text>
    </View>
  );
}

/** Reservation as a timeline entry: time on the left, card on the right (reference: Calendar & Events). */
/** `showDay` adds the day (Today / Tomorrow / Sat 28 Nov) above the time when a list spans several days. */
export function ReservationTimelineItem({ reservation, onPress, last, showUser, showDay }: { reservation: Reservation; onPress: () => void; last?: boolean; showUser?: boolean; showDay?: boolean }) {
  const active = reservation.status === 'Approved' || reservation.status === 'Pending';
  return (
    <View style={styles.timelineRow}>
      <View style={styles.timelineLeft}>
        <View style={[styles.timelineDot, active ? { backgroundColor: colors.primary } : { borderWidth: 2, borderColor: colors.primaryMuted, backgroundColor: colors.surface }]} />
        {!last && <View style={styles.timelineLine} />}
      </View>
      <View style={styles.timelineTime}>
        {showDay && <Text style={[type.caption, { color: colors.primary, fontFamily: fonts.semibold }]} numberOfLines={1}>{relativeDay(reservation.date)}</Text>}
        <Text style={[type.h3, { fontSize: 14 }]}>{formatTime(reservation.startTime)}</Text>
        <Text style={type.caption}>to {formatTime(reservation.endTime)}</Text>
      </View>
      <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.timelineCard, pressed && { opacity: 0.9 }]}>
        <View style={[styles.accentBar, { backgroundColor: active ? colors.primary : colors.border }]} />
        <FacilityImage facility={reservation.facility} style={{ width: 48, height: 48 }} rounded={10} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={type.h3} numberOfLines={1}>{reservation.facility.name}</Text>
          <Text style={type.small} numberOfLines={1}>{showUser ? `${reservation.user.name} · ` : ''}{reservation.purpose}</Text>
          <Badge label={reservation.status} />
        </View>
      </Pressable>
    </View>
  );
}

/** Reservation as a regular list card. */
/**
 * A tappable card that may carry its own action buttons. Buttons can't sit inside another button
 * (invalid on web, confusing for screen readers), so with actions only the content area is tappable.
 */
function ActionCard({ onPress, actions, children }: { onPress: () => void; actions?: ReactNode; children: ReactNode }) {
  if (!actions) return <Card onPress={onPress}>{children}</Card>;
  return (
    <Card padded={false}>
      <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [{ padding: spacing.lg, paddingBottom: spacing.md, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg }, pressed && { backgroundColor: colors.surfaceAlt }]}>
        {children}
      </Pressable>
      <View style={styles.cardActions}>{actions}</View>
    </Card>
  );
}

export function ReservationCard({ reservation, onPress, showUser, actions }: { reservation: Reservation; onPress: () => void; showUser?: boolean; actions?: ReactNode }) {
  return (
    <ActionCard onPress={onPress} actions={actions}>
      <View style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
        <FacilityImage facility={reservation.facility} style={{ width: 60, height: 60 }} rounded={12} />
        <View style={{ flex: 1, gap: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Text style={[type.h3, { flex: 1 }]} numberOfLines={1}>{reservation.facility.name}</Text>
            <Badge label={reservation.status} />
          </View>
          <Meta icon="calendar-outline" text={`${relativeDay(reservation.date)} · ${formatTime(reservation.startTime)}–${formatTime(reservation.endTime)}`} />
          {showUser ? <Meta icon="person-outline" text={`${reservation.user.name} (${reservation.user.studentId ?? '—'})`} /> : <Text style={type.small} numberOfLines={1}>{reservation.purpose}</Text>}
        </View>
      </View>
    </ActionCard>
  );
}

const paymentIcon: Record<string, IconName> = {
  Tuition: 'school-outline',
  'Facility Booking': 'business-outline',
  'Library Fine': 'library-outline',
  Accommodation: 'bed-outline',
  'Exam Fee': 'document-text-outline',
  Other: 'receipt-outline',
};

export function PaymentRow({ payment, onPress, showStudent }: { payment: Payment; onPress: () => void; showStudent?: boolean }) {
  const due = payment.status === 'Pending' || payment.status === 'Overdue';
  return (
    <Card onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <View style={[styles.squareIcon, { backgroundColor: payment.status === 'Overdue' ? colors.dangerSoft : colors.primarySoft }]}>
        <Ionicons name={paymentIcon[payment.type] ?? 'receipt-outline'} size={20} color={payment.status === 'Overdue' ? colors.danger : colors.primary} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={type.bodyMedium} numberOfLines={1}>{payment.description}</Text>
        <Text style={type.small} numberOfLines={1}>
          {showStudent ? `${payment.student.name} · ` : ''}
          {due ? `Due ${formatDate(payment.dueDate)}` : payment.paidAt ? `Paid ${formatDate(payment.paidAt)}` : payment.type}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        <Text style={[type.h3, { fontSize: 15 }]}>{formatMoney(payment.amount, payment.currency)}</Text>
        <Badge label={payment.status} />
      </View>
    </Card>
  );
}

export function ComplaintCard({ complaint, onPress, showUser }: { complaint: Complaint; onPress: () => void; showUser?: boolean }) {
  const isMaint = complaint.type === 'Maintenance';
  return (
    <Card onPress={onPress} style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View style={[styles.squareIcon, { width: 34, height: 34, backgroundColor: isMaint ? colors.infoSoft : colors.accentSoft }]}>
          <Ionicons name={isMaint ? 'construct-outline' : 'chatbubble-ellipses-outline'} size={17} color={isMaint ? colors.info : colors.accentInk} />
        </View>
        <Text style={[type.caption, { flex: 1 }]}>{complaint.ticketNo} · {complaint.category}</Text>
        <Text style={type.caption}>{timeAgo(complaint.createdAt)}</Text>
      </View>
      <Text style={type.h3} numberOfLines={1}>{complaint.title}</Text>
      <Text style={type.small} numberOfLines={2}>{complaint.description}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' }}>
        <Badge label={complaint.status} />
        <Badge label={`${complaint.priority} priority`} tone={complaint.priority === 'High' ? 'danger' : complaint.priority === 'Medium' ? 'warning' : 'neutral'} icon="flag-outline" />
        {complaint.attachments.length > 0 && <Meta icon="image-outline" text={`${complaint.attachments.length}`} />}
        {showUser && <Meta icon="person-outline" text={complaint.user.name} />}
      </View>
    </Card>
  );
}

export function VisitorCard({ visitor, onPress, showHost, actions }: { visitor: Visitor; onPress: () => void; showHost?: boolean; actions?: ReactNode }) {
  const host = visitor.hostType === 'Self'
    ? (showHost ? `Visiting ${visitor.registeredBy.name}` : 'Visiting you')
    : visitor.hostType === 'Staff' && visitor.hostStaff
      ? `Visiting ${visitor.hostStaff.title} ${visitor.hostStaff.lastName}`
      : `Visiting ${visitor.hostDepartment}`;
  return (
    <ActionCard onPress={onPress} actions={actions}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Avatar name={visitor.visitorName} size={46} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={type.h3} numberOfLines={1}>{visitor.visitorName}</Text>
          <Text style={type.small} numberOfLines={1}>{host}</Text>
          <Meta icon="calendar-outline" text={`${relativeDay(visitor.visitDate)} · ${formatTime(visitor.expectedArrival)}`} />
        </View>
        <Badge label={visitor.status} />
      </View>
    </ActionCard>
  );
}

export function StaffRow({ staff, onPress }: { staff: Staff; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <Avatar name={`${staff.firstName} ${staff.lastName}`} uri={staff.photo?.url} size={50} />
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={type.h3} numberOfLines={1}>{staff.fullName}</Text>
        <Text style={type.small} numberOfLines={1}>{staff.jobTitle}</Text>
        <Text style={[type.caption, { color: colors.primary }]} numberOfLines={1}>{staff.department}</Text>
      </View>
      {!staff.isActive && <Badge label="Inactive" tone="neutral" />}
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Card>
  );
}

const styles = StyleSheet.create({
  facilityOverlay: { position: 'absolute', top: spacing.md, left: spacing.md },
  cardActions: { flexDirection: 'row', gap: spacing.sm, marginHorizontal: spacing.lg, paddingVertical: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
  metaRow: { flexDirection: 'row', gap: spacing.md, flexWrap: 'wrap' },
  timelineRow: { flexDirection: 'row', alignItems: 'stretch', minHeight: 96 },
  timelineLeft: { width: 18, alignItems: 'center', paddingTop: 22 },
  timelineDot: { width: 12, height: 12, borderRadius: 6 },
  timelineLine: { flex: 1, width: 2, backgroundColor: colors.border, marginTop: 4 },
  timelineTime: { width: 82, paddingTop: 16, paddingLeft: 6 },
  timelineCard: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.md,
    padding: spacing.md, paddingLeft: spacing.lg, marginBottom: spacing.md, overflow: 'hidden', ...shadow.card,
  },
  accentBar: { position: 'absolute', left: 0, top: 10, bottom: 10, width: 3, borderRadius: 2 },
  squareIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});

export const cardFonts = fonts;
