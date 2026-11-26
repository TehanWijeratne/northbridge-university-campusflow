import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { toApiError, type LocalImage } from '@/api/client';
import { newsApi } from '@/api/services';
import { NEWS_CATEGORIES, type NewsItem, type NewsType } from '@/api/types';
import { Footer, Header, Screen } from '@/components/ui/Screen';
import { DateField, FormSection, ImageField, SelectField, SwitchRow, TextField, TimeField } from '@/components/ui/forms';
import { Banner, Button, LoadingState, Segmented } from '@/components/ui/primitives';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi } from '@/hooks/useApi';
import { todayISO } from '@/lib/format';
import { hasErrors, rules, validate } from '@/lib/validation';

/** Module 7 - create / edit a news post or event (admin), with photo upload to Cloudinary. */
export default function NewsForm() {
  const { id, type } = useLocalSearchParams<{ id?: string; type?: string }>();
  const existing = useApi(() => (id ? newsApi.get(id) : Promise.resolve(null)), [id]);
  if (existing.loading) return <Screen header={<Header title="Edit post" />}><LoadingState /></Screen>;
  return <NewsFormBody key={existing.data?._id ?? 'new'} id={id} initial={existing.data} defaultType={type === 'Event' ? 'Event' : 'News'} />;
}

function NewsFormBody({ id, initial: n, defaultType }: { id?: string; initial: NewsItem | null; defaultType: NewsType }) {
  const router = useRouter();
  const { toast } = useFeedback();
  const [kind, setKind] = useState<NewsType>(n?.type ?? defaultType);
  const [values, setValues] = useState({
    title: n?.title ?? '', summary: n?.summary ?? '', content: n?.content ?? '', category: n?.category ?? 'Campus',
    eventDate: n?.eventDate ?? '', startTime: n?.startTime ?? '', endTime: n?.endTime ?? '', location: n?.location ?? '',
  });
  const [published, setPublished] = useState(n?.isPublished ?? true);
  const [image, setImage] = useState<LocalImage | null>(null);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const isEvent = kind === 'Event';

  const set = (k: keyof typeof values) => (v: string) => {
    setValues((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async () => {
    const errs = validate(values, {
      title: [rules.required('Title'), rules.minLength(3, 'Title')],
      summary: [rules.required('Summary'), rules.minLength(10, 'Summary')],
      ...(isEvent
        ? {
            eventDate: [rules.required('Event date')],
            endTime: [(v: string) => (!v || !values.startTime || v > values.startTime ? null : 'End time must be after start time')],
          }
        : {}),
    });
    setErrors(errs);
    setFormError('');
    if (hasErrors(errs)) return;

    const data = {
      type: kind, title: values.title.trim(), summary: values.summary.trim(), content: values.content.trim(), category: values.category,
      isPublished: published,
      ...(isEvent ? { eventDate: values.eventDate, startTime: values.startTime, endTime: values.endTime, location: values.location.trim() } : {}),
    };
    setSaving(true);
    try {
      const saved = id ? await newsApi.update(id, data, image) : await newsApi.create(data, image);
      toast(id ? 'Post updated' : published ? 'Published' : 'Saved as draft');
      if (id) router.back();
      else router.replace(`/news/${saved._id}`);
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
      header={<Header title={id ? 'Edit post' : isEvent ? 'New event' : 'New news post'} />}
      footer={<Footer><Button title={id ? 'Save changes' : published ? 'Publish' : 'Save draft'} icon="checkmark" onPress={submit} loading={saving} /></Footer>}
    >
      {!!formError && <Banner tone="danger" icon="alert-circle" text={formError} />}
      {!id && <Segmented value={kind} onChange={setKind} options={[{ value: 'News', label: 'News' }, { value: 'Event', label: 'Event' }]} />}
      <ImageField label="Cover photo" imageUri={image?.uri ?? n?.image?.url} onPick={setImage} onError={(m) => toast(m, 'error')} />

      <FormSection title="Content">
        <TextField label="Title" required placeholder={isEvent ? 'e.g. Careers Fair 2026' : 'e.g. Library extends opening hours'} value={values.title} onChangeText={set('title')} error={errors.title} maxLength={120} />
        <TextField label="Summary" required multiline placeholder="One or two sentences shown on the card" value={values.summary} onChangeText={set('summary')} error={errors.summary} maxLength={280} />
        <TextField label="Full text" multiline placeholder="Details, links, what to bring…" value={values.content} onChangeText={set('content')} maxLength={5000} />
        <SelectField label="Category" icon="pricetag-outline" value={values.category} onChange={set('category')} options={NEWS_CATEGORIES} />
      </FormSection>

      {isEvent && (
        <FormSection title="When & where">
          <DateField label="Date" required value={values.eventDate} onChange={set('eventDate')} error={errors.eventDate} minDate={id ? undefined : todayISO()} />
          <TimeField label="Starts" value={values.startTime} onChange={set('startTime')} from="07:00" to="22:00" />
          <TimeField label="Ends" value={values.endTime} onChange={set('endTime')} from="07:30" to="23:30" error={errors.endTime} />
          <TextField label="Location" icon="location-outline" placeholder="e.g. Grantham Auditorium" value={values.location} onChangeText={set('location')} />
        </FormSection>
      )}

      <SwitchRow label="Published" description="Students only see published posts" value={published} onChange={setPublished} />
    </Screen>
  );
}
