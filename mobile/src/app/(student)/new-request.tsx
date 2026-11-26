import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { toApiError, type LocalImage } from '@/api/client';
import { complaintApi } from '@/api/services';
import { COMPLAINT_CATEGORIES, type Complaint } from '@/api/types';
import { Footer, Header, Screen } from '@/components/ui/Screen';
import { ChoiceField, FormSection, MultiImageField, SelectField, TextField } from '@/components/ui/forms';
import { Banner, Button, LoadingState, Segmented } from '@/components/ui/primitives';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi } from '@/hooks/useApi';
import { hasErrors, rules, validate } from '@/lib/validation';

type Kind = 'Maintenance' | 'Complaint';

/** Module 5 - submit (or edit) a maintenance request / complaint with up to 3 photos. */
export default function NewRequest() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const existing = useApi(() => (edit ? complaintApi.get(edit) : Promise.resolve(null)), [edit]);
  if (existing.loading) return <Screen header={<Header title="Edit request" />}><LoadingState /></Screen>;
  return <RequestForm key={existing.data?._id ?? 'new'} edit={edit} initial={existing.data} />;
}

/** Form state is initialised once from `initial` (the record being edited, if any). */
function RequestForm({ edit, initial }: { edit?: string; initial: Complaint | null }) {
  const router = useRouter();
  const { toast } = useFeedback();
  const [kind, setKind] = useState<Kind>(initial?.type ?? 'Maintenance');
  const [values, setValues] = useState({
    category: initial?.category ?? '', title: initial?.title ?? '', description: initial?.description ?? '',
    location: initial?.location ?? '', priority: initial?.priority ?? 'Medium',
  });
  const [photos, setPhotos] = useState<LocalImage[]>([]);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k: keyof typeof values) => (v: string) => {
    setValues((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async () => {
    const errs = validate(values, {
      category: [rules.required('Category')],
      title: [rules.required('Title'), rules.minLength(4, 'Title')],
      description: [rules.required('Description'), rules.minLength(10, 'Description')],
    });
    setErrors(errs);
    setFormError('');
    if (hasErrors(errs)) return;
    setSaving(true);
    try {
      const body = { type: kind, ...values, title: values.title.trim(), description: values.description.trim(), location: values.location.trim() };
      const c = edit
        ? await complaintApi.update(edit, { ...body, type: undefined } as never, photos)
        : await complaintApi.create(body, photos);
      toast(edit ? 'Request updated' : `Request ${c.ticketNo} submitted`);
      router.replace(`/request/${c._id}`);
    } catch (e) {
      const err = toApiError(e);
      setFormError(err.message);
      setErrors(err.fields);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      header={<Header title={edit ? 'Edit request' : 'Report an issue'} />}
      footer={<Footer><Button title={edit ? 'Save changes' : 'Submit request'} icon="paper-plane-outline" onPress={submit} loading={saving} /></Footer>}
    >
      {!edit && (
        <Segmented value={kind} onChange={setKind} options={[{ value: 'Maintenance', label: 'Maintenance' }, { value: 'Complaint', label: 'Complaint' }]} />
      )}
      <Banner
        icon={kind === 'Maintenance' ? 'construct-outline' : 'chatbubble-ellipses-outline'}
        text={kind === 'Maintenance'
          ? 'Report something broken or unsafe. Estates & Facilities will assign a technician.'
          : 'Raise a concern about campus services. Student Affairs reviews every complaint.'}
      />
      {!!formError && <Banner tone="danger" icon="alert-circle" text={formError} />}

      <FormSection>
        <SelectField label="Category" required icon="pricetag-outline" value={values.category} onChange={set('category')} options={COMPLAINT_CATEGORIES} error={errors.category} />
        <TextField label="Title" required icon="create-outline" placeholder={kind === 'Maintenance' ? 'e.g. Leaking tap in washroom' : 'e.g. Noise near the library'} value={values.title} onChangeText={set('title')} error={errors.title} maxLength={120} />
        <TextField label="Description" required multiline placeholder="What happened, when, and how it affects you…" value={values.description} onChangeText={set('description')} error={errors.description} maxLength={2000} hint={`${values.description.length}/2000`} />
        <TextField label="Location" icon="location-outline" placeholder="Building, floor, room" value={values.location} onChangeText={set('location')} />
        <ChoiceField label="Urgency" options={['Low', 'Medium', 'High']} value={values.priority} onChange={set('priority')} />
      </FormSection>

      <FormSection title="Photos">
        <MultiImageField images={photos} onChange={setPhotos} existing={initial?.attachments.length ?? 0} onError={(m) => toast(m, 'error')} />
      </FormSection>
    </Screen>
  );
}
