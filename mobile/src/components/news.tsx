import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NewsItem } from '@/api/types';
import { formatDate, formatTime, fromISODate, timeAgo, todayISO } from '@/lib/format';
import { colors, fonts, gradients, radius, shadow, spacing, type } from '@/theme';
import { Badge } from './ui/primitives';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Post photo, or a blue gradient with a newspaper/calendar icon when none was uploaded. */
export function NewsImage({ item, style }: { item: Pick<NewsItem, 'image' | 'type' | 'title'>; style?: object }) {
  if (item.image?.url) {
    return <Image source={{ uri: item.image.url }} style={[{ backgroundColor: colors.primarySoft }, style]} contentFit="cover" transition={200} accessibilityLabel={item.title} />;
  }
  return (
    <LinearGradient colors={gradients.welcome} style={[{ alignItems: 'center', justifyContent: 'center' }, style]}>
      <Ionicons name={item.type === 'Event' ? 'calendar' : 'newspaper'} size={26} color="rgba(255,255,255,0.85)" />
    </LinearGradient>
  );
}

/** Small "28 NOV" tile used on event cards. */
export function DateTile({ iso }: { iso: string }) {
  const d = fromISODate(iso);
  return (
    <View style={styles.dateTile}>
      <Text style={styles.dateDay}>{d.getDate()}</Text>
      <Text style={styles.dateMonth}>{MONTHS[d.getMonth()].toUpperCase()}</Text>
    </View>
  );
}

/**
 * List card for a news post or event (reference: News / Events cards with the photo on the right).
 * `admin` shows a Draft badge for unpublished posts.
 */
export function NewsCard({ item, onPress, admin }: { item: NewsItem; onPress: () => void; admin?: boolean }) {
  const isEvent = item.type === 'Event';
  const past = isEvent && !!item.eventDate && item.eventDate < todayISO();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}>
      <View style={styles.body}>
        <View style={styles.topRow}>
          {isEvent && item.eventDate ? <DateTile iso={item.eventDate} /> : null}
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.category}>{item.category.toUpperCase()}</Text>
            <Text style={type.h3} numberOfLines={2}>{item.title}</Text>
          </View>
        </View>
        <Text style={type.small} numberOfLines={2}>{item.summary}</Text>
        <View style={styles.metaRow}>
          {isEvent ? (
            <>
              {!!item.startTime && <Meta icon="time-outline" text={`${formatTime(item.startTime)}${item.endTime ? ` – ${formatTime(item.endTime)}` : ''}`} />}
              {!!item.location && <Meta icon="location-outline" text={item.location} />}
            </>
          ) : (
            <Meta icon="time-outline" text={timeAgo(item.createdAt)} />
          )}
          {past && <Badge label="Past" tone="neutral" />}
          {admin && !item.isPublished && <Badge label="Draft" tone="warning" />}
        </View>
      </View>
      <NewsImage item={item} style={styles.thumb} />
    </Pressable>
  );
}

function Meta({ icon, text }: { icon: 'time-outline' | 'location-outline'; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 }}>
      <Ionicons name={icon} size={13} color={colors.textMuted} />
      <Text style={type.caption} numberOfLines={1}>{text}</Text>
    </View>
  );
}

/** "Sat, 28 Nov · 10:00 AM – 4:00 PM" */
export function eventWhen(item: Pick<NewsItem, 'eventDate' | 'startTime' | 'endTime'>) {
  if (!item.eventDate) return '';
  const time = item.startTime ? ` · ${formatTime(item.startTime)}${item.endTime ? ` – ${formatTime(item.endTime)}` : ''}` : '';
  return `${formatDate(item.eventDate, { weekday: true })}${time}`;
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden',
    borderWidth: 1, borderColor: colors.divider, ...shadow.card,
  },
  body: { flex: 1, padding: spacing.md, gap: 6 },
  topRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  category: { fontFamily: fonts.semibold, fontSize: 10, letterSpacing: 0.8, color: colors.primary },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flexWrap: 'wrap' },
  thumb: { width: 104, alignSelf: 'stretch', minHeight: 120 },
  dateTile: { width: 44, paddingVertical: 4, borderRadius: radius.md, backgroundColor: colors.accent, alignItems: 'center' },
  dateDay: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 21, color: colors.onAccent },
  dateMonth: { fontFamily: fonts.semibold, fontSize: 10, color: colors.onAccent, letterSpacing: 0.5 },
});
