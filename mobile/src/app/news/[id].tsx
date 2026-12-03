import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { toApiError } from '@/api/client';
import { newsApi } from '@/api/services';
import { DateTile, NewsImage, eventWhen } from '@/components/news';
import { Footer } from '@/components/ui/Screen';
import { Badge, Button, Card, ErrorState, InfoRow, LoadingState } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi } from '@/hooks/useApi';
import { formatDate } from '@/lib/format';
import { colors, fonts, spacing, type } from '@/theme';

/** Module 7 - a single news post or event. Admins can edit, publish/unpublish and delete. */
export default function NewsDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { confirm, toast } = useFeedback();
  const isAdmin = user?.role === 'admin';
  const { data: item, loading, error, reload, setData } = useApi(() => newsApi.get(id), [id]);
  const [busy, setBusy] = useState(false);

  if (loading) return <SafeAreaView style={styles.root}><LoadingState /></SafeAreaView>;
  if (error || !item) return <SafeAreaView style={styles.root}><ErrorState message={error?.message ?? 'Post not found'} onRetry={reload} /></SafeAreaView>;
  const isEvent = item.type === 'Event';

  const togglePublish = async () => {
    setBusy(true);
    try {
      setData(await newsApi.update(item._id, { isPublished: !item.isPublished }));
      toast(item.isPublished ? 'Moved to drafts' : 'Published');
    } catch (e) {
      toast(toApiError(e).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const { ok } = await confirm({ title: `Delete this ${isEvent ? 'event' : 'post'}?`, message: 'Students will no longer see it. This cannot be undone.', confirmText: 'Delete', destructive: true });
    if (!ok) return;
    try {
      await newsApi.remove(item._id);
      toast('Deleted');
      router.back();
    } catch (e) {
      toast(toApiError(e).message, 'error');
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxxl }} showsVerticalScrollIndicator={false}>
        <View style={{ height: 260 }}>
          <NewsImage item={item} style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(0,0,0,0.35)', 'transparent', 'rgba(15,34,61,0.75)']} style={StyleSheet.absoluteFill} />
          <SafeAreaView edges={['top']} style={styles.heroBar}>
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.roundBtn} accessibilityRole="button" accessibilityLabel="Go back">
              <Ionicons name="chevron-back" size={22} color={colors.text} />
            </Pressable>
          </SafeAreaView>
          <View style={styles.heroText}>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Badge label={isEvent ? 'Event' : 'News'} tone="accent" icon={isEvent ? 'calendar' : 'newspaper'} />
              {!item.isPublished && <Badge label="Draft" tone="warning" />}
            </View>
            <Text style={styles.title}>{item.title}</Text>
          </View>
        </View>

        <View style={{ padding: spacing.lg, gap: spacing.lg }}>
          {isEvent && item.eventDate ? (
            <Card style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
              <DateTile iso={item.eventDate} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={type.bodyMedium}>{eventWhen(item)}</Text>
                {!!item.location && <Text style={type.small}>{item.location}</Text>}
              </View>
            </Card>
          ) : null}

          <Text style={[type.body, { fontFamily: fonts.medium, color: colors.text }]}>{item.summary}</Text>
          {!!item.content && <Text style={[type.body, { color: colors.textSecondary, lineHeight: 23 }]}>{item.content}</Text>}

          <Card padded={false}>
            <InfoRow icon="pricetag-outline" label="Category" value={item.category} />
            <InfoRow icon="time-outline" label="Posted" value={formatDate(item.createdAt, { year: true })} />
            {!!item.createdBy?.name && <InfoRow icon="person-outline" label="Posted by" value={item.createdBy.name} last />}
          </Card>
        </View>
      </ScrollView>

      {isAdmin && (
        <Footer>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button title="Edit" icon="create-outline" variant="soft" style={{ flex: 1 }} onPress={() => router.push(`/admin/news-form?id=${item._id}`)} />
            <Button title={item.isPublished ? 'Unpublish' : 'Publish'} icon={item.isPublished ? 'eye-off-outline' : 'megaphone-outline'} style={{ flex: 1 }} loading={busy} onPress={togglePublish} />
          </View>
          <Button title="Delete" icon="trash-outline" variant="danger" onPress={remove} />
        </Footer>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  heroBar: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  roundBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  heroText: { position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: spacing.lg, gap: spacing.sm },
  title: { color: '#fff', fontFamily: fonts.semibold, fontSize: 22, lineHeight: 29 },
});
