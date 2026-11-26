import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { toApiError } from '@/api/client';
import { complaintApi, staffApi } from '@/api/services';
import { COMPLAINT_STATUSES, type Complaint } from '@/api/types';
import { Footer, Header, Screen } from '@/components/ui/Screen';
import { ChoiceField, FormSection, SelectField, TextField } from '@/components/ui/forms';
import { Avatar, Badge, Banner, Button, Card, ErrorState, InfoRow, LoadingState } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi } from '@/hooks/useApi';
import { formatDateTime } from '@/lib/format';
import { colors, spacing, statusTone, toneColors, type } from '@/theme';

export default function RequestDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { toast, confirm } = useFeedback();
  const isAdmin = user?.role === 'admin';
  const { data: c, setData, loading, error, reload } = useApi(() => complaintApi.get(id), [id]);
  const [preview, setPreview] = useState<string | null>(null);

  if (loading) return <Screen header={<Header title="Request" />}><LoadingState /></Screen>;
  if (error || !c) return <Screen header={<Header title="Request" />}><ErrorState message={error?.message ?? 'Not found'} onRetry={reload} /></Screen>;

  const withdraw = async () => {
    const { ok } = await confirm({ title: isAdmin ? 'Delete request?' : 'Withdraw request?', message: 'This removes the request and its photos.', confirmText: isAdmin ? 'Delete' : 'Withdraw', destructive: true });
    if (!ok) return;
    try {
      await complaintApi.remove(id);
      toast(isAdmin ? 'Request deleted' : 'Request withdrawn');
      router.back();
    } catch (e) {
      toast(toApiError(e).message, 'error');
    }
  };

  const closed = c.status === 'Resolved' || c.status === 'Rejected';

  return (
    <Screen
      header={<Header title={c.type === 'Maintenance' ? 'Maintenance request' : 'Complaint'} subtitle={c.ticketNo} />}
      footer={!isAdmin && c.status === 'Submitted' ? (
        <Footer>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button title="Withdraw" variant="danger" onPress={withdraw} style={{ flex: 1 }} />
            <Button title="Edit" icon="create-outline" variant="soft" onPress={() => router.push({ pathname: '/new-request', params: { edit: id } })} style={{ flex: 1 }} />
          </View>
        </Footer>
      ) : undefined}
    >
      <Card style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
          <Badge label={c.status} />
          <Badge label={`${c.priority} priority`} tone={statusTone[c.priority]} icon="flag-outline" />
          <Badge label={c.category} tone="primary" icon="pricetag-outline" />
        </View>
        <Text style={type.h2}>{c.title}</Text>
        <Text style={[type.body, { color: colors.textSecondary }]}>{c.description}</Text>
      </Card>

      {c.attachments.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
          {c.attachments.map((a) => (
            <Pressable key={a.publicId} onPress={() => setPreview(a.url)} accessibilityRole="imagebutton" accessibilityLabel="View photo">
              <Image source={{ uri: a.url }} style={styles.photo} contentFit="cover" transition={150} />
            </Pressable>
          ))}
        </ScrollView>
      )}

      {!!c.adminResponse && <Banner tone={c.status === 'Rejected' ? 'danger' : 'info'} icon="chatbox-ellipses-outline" text={`Response from Northbridge: ${c.adminResponse}`} />}

      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <InfoRow icon="location-outline" label="Location" value={c.location || null} />
        <InfoRow icon="person-outline" label="Reported by" value={`${c.user.name}${c.user.studentId ? ` · ${c.user.studentId}` : ''}`} />
        <InfoRow icon="time-outline" label="Submitted" value={formatDateTime(c.createdAt)} last={!c.assignedTo} />
        {c.assignedTo && (
          <View style={styles.assignee}>
            <Avatar name={`${c.assignedTo.firstName} ${c.assignedTo.lastName}`} uri={c.assignedTo.photo?.url} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={type.caption}>Assigned to</Text>
              <Text style={type.bodyMedium}>{c.assignedTo.title} {c.assignedTo.firstName} {c.assignedTo.lastName}</Text>
              <Text style={type.small}>{c.assignedTo.jobTitle}</Text>
            </View>
          </View>
        )}
      </Card>

      <View>
        <Text style={[type.h3, { marginBottom: spacing.md }]}>Progress</Text>
        <Card>
          {c.history.map((h, i) => {
            const tone = toneColors[statusTone[h.status] ?? 'neutral'];
            const last = i === c.history.length - 1;
            return (
              <View key={i} style={{ flexDirection: 'row', gap: spacing.md }}>
                <View style={{ alignItems: 'center' }}>
                  <View style={[styles.dot, { backgroundColor: tone.fg }]} />
                  {!last && <View style={styles.line} />}
                </View>
                <View style={{ flex: 1, paddingBottom: last ? 0 : spacing.lg }}>
                  <Text style={type.bodyMedium}>{h.status}</Text>
                  {!!h.note && <Text style={type.small}>{h.note}</Text>}
                  <Text style={type.caption}>{formatDateTime(h.at)}{h.changedBy ? ` · ${h.changedBy.name}` : ''}</Text>
                </View>
              </View>
            );
          })}
        </Card>
      </View>

      {/* key resets the panel's form state whenever the saved record changes */}
      {isAdmin && !closed && <ManagePanel key={`${c.status}|${c.priority}|${c.assignedTo?._id}|${c.adminResponse}`} complaint={c} onSaved={setData} />}
      {isAdmin && <Button title="Delete request" icon="trash-outline" variant="danger" onPress={withdraw} />}

      <Modal visible={!!preview} transparent animationType="fade" onRequestClose={() => setPreview(null)}>
        <Pressable style={styles.previewBg} onPress={() => setPreview(null)} accessibilityLabel="Close photo">
          {preview && <Image source={{ uri: preview }} style={{ width: '100%', height: '75%' }} contentFit="contain" />}
        </Pressable>
      </Modal>
    </Screen>
  );
}

/** Admin controls: status, staff assignment, priority and a response to the student. */
function ManagePanel({ complaint, onSaved }: { complaint: Complaint; onSaved: (c: Complaint) => void }) {
  const { toast } = useFeedback();
  const staff = useApi(() => staffApi.list({ active: true }), []);
  const [status, setStatus] = useState<string>(complaint.status);
  const [assignee, setAssignee] = useState(complaint.assignedTo?._id ?? '');
  const [priority, setPriority] = useState<string>(complaint.priority);
  const [response, setResponse] = useState(complaint.adminResponse);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const updated = await complaintApi.manage(complaint._id, {
        status: status !== complaint.status ? status : undefined,
        assignedTo: assignee !== (complaint.assignedTo?._id ?? '') ? assignee || null : undefined,
        priority: priority !== complaint.priority ? priority : undefined,
        adminResponse: response !== complaint.adminResponse ? response : undefined,
      });
      onSaved(updated);
      toast('Request updated');
    } catch (e) {
      toast(toApiError(e).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const staffOptions = [
    { value: '', label: 'Unassigned' },
    ...(staff.data ?? []).map((s) => ({ value: s._id, label: s.fullName, subtitle: `${s.jobTitle} · ${s.department}` })),
  ];

  return (
    <FormSection title="Manage request">
      <SelectField label="Status" icon="flag-outline" value={status} onChange={setStatus} options={COMPLAINT_STATUSES} />
      <SelectField label="Assign to staff" icon="person-outline" value={assignee} onChange={setAssignee} options={staffOptions} searchable placeholder={staff.loading ? 'Loading staff…' : 'Choose a staff member'} />
      <ChoiceField label="Priority" options={['Low', 'Medium', 'High']} value={priority} onChange={setPriority} />
      <TextField label="Response to student" multiline placeholder="e.g. An electrician will visit on Monday morning." value={response} onChangeText={setResponse} maxLength={1000} />
      <Button title="Save updates" icon="checkmark" onPress={save} loading={saving} />
    </FormSection>
  );
}

const styles = StyleSheet.create({
  photo: { width: 140, height: 110, borderRadius: 12, backgroundColor: colors.primarySoft },
  assignee: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 5 },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginTop: 2 },
  previewBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center' },
});
