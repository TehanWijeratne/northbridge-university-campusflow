import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { toApiError, type LocalImage } from '@/api/client';
import { facilityApi } from '@/api/services';
import { FACILITY_CATEGORIES, type Facility } from '@/api/types';
import { Footer, Header, Screen } from '@/components/ui/Screen';
import { FormSection, ImageField, SelectField, SwitchRow, TextField, TimeField } from '@/components/ui/forms';
import { Banner, Button, LoadingState } from '@/components/ui/primitives';
import { useFeedback } from '@/context/FeedbackContext';
import { useApi } from '@/hooks/useApi';
import { hasErrors, rules, validate } from '@/lib/validation';

const EMPTY = {
  name: '', code: '', category: '', building: '', location: '', description: '', capacity: '',
  amenities: '', openingTime: '08:00', closingTime: '20:00', hourlyRate: '0',
};

/** Module 1 - create / edit a facility (admin), including photo upload. */
export default function FacilityForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useApi(() => (id ? facilityApi.get(id) : Promise.resolve(null)), [id]);
  if (existing.loading) return <Screen header={<Header title="Edit facility" />}><LoadingState /></Screen>;
  return <FacilityFormBody key={existing.data?._id ?? 'new'} id={id} initial={existing.data} />;
}

function FacilityFormBody({ id, initial: f }: { id?: string; initial: Facility | null }) {
  const router = useRouter();
  const { toast } = useFeedback();
  const [values, setValues] = useState(
    f
      ? {
          name: f.name, code: f.code, category: f.category, building: f.building, location: f.location, description: f.description,
          capacity: String(f.capacity), amenities: f.amenities.join(', '), openingTime: f.openingTime, closingTime: f.closingTime, hourlyRate: String(f.hourlyRate),
        }
      : EMPTY,
  );
  const [available, setAvailable] = useState(f?.isAvailable ?? true);
  const [image, setImage] = useState<LocalImage | null>(null);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k: keyof typeof values) => (v: string) => {
    setValues((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async () => {
    const errs = validate(values, {
      name: [rules.required('Name'), rules.minLength(2, 'Name')],
      code: [rules.required('Code'), (v) => (/^[A-Za-z0-9-]{2,12}$/.test(v.trim()) ? null : 'Code: 2-12 letters, numbers or dashes')],
      category: [rules.required('Category')],
      building: [rules.required('Building')],
      capacity: [rules.number(1, 5000, 'Capacity')],
      hourlyRate: [rules.number(0, 10000, 'Hourly rate')],
      closingTime: [(v) => (v > values.openingTime ? null : 'Closing time must be after opening time')],
    });
    setErrors(errs);
    setFormError('');
    if (hasErrors(errs)) return;

    const data = {
      name: values.name.trim(), code: values.code.trim().toUpperCase(), category: values.category, building: values.building.trim(),
      location: values.location.trim(), description: values.description.trim(), capacity: Number(values.capacity),
      amenities: values.amenities.split(',').map((a) => a.trim()).filter(Boolean),
      openingTime: values.openingTime, closingTime: values.closingTime, hourlyRate: Number(values.hourlyRate), isAvailable: available,
    };
    setSaving(true);
    try {
      const f = id ? await facilityApi.update(id, data, image) : await facilityApi.create(data, image);
      toast(id ? 'Facility updated' : 'Facility created');
      if (id) router.back();
      else router.replace(`/facility/${f._id}`);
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
      header={<Header title={id ? 'Edit facility' : 'New facility'} />}
      footer={<Footer><Button title={id ? 'Save changes' : 'Create facility'} icon="checkmark" onPress={submit} loading={saving} /></Footer>}
    >
      {!!formError && <Banner tone="danger" icon="alert-circle" text={formError} />}
      <ImageField label="Facility photo" imageUri={image?.uri ?? f?.image?.url} onPick={setImage} onError={(m) => toast(m, 'error')} />

      <FormSection title="Basics">
        <TextField label="Name" required icon="business-outline" placeholder="e.g. Kepler Computing Lab B" value={values.name} onChangeText={set('name')} error={errors.name} />
        <TextField label="Code" required icon="barcode-outline" placeholder="KEP-LAB-B" autoCapitalize="characters" value={values.code} onChangeText={set('code')} error={errors.code} />
        <SelectField label="Category" required icon="pricetag-outline" value={values.category} onChange={set('category')} options={FACILITY_CATEGORIES} error={errors.category} />
        <TextField label="Description" multiline value={values.description} onChangeText={set('description')} maxLength={2000} placeholder="What makes this space useful?" />
      </FormSection>

      <FormSection title="Location">
        <TextField label="Building" required icon="location-outline" placeholder="e.g. Kepler Science Centre" value={values.building} onChangeText={set('building')} error={errors.building} />
        <TextField label="Floor / room" icon="navigate-outline" placeholder="Level 2, Room 210" value={values.location} onChangeText={set('location')} />
      </FormSection>

      <FormSection title="Booking rules">
        <TextField label="Capacity" required icon="people-outline" keyboardType="number-pad" value={values.capacity} onChangeText={set('capacity')} error={errors.capacity} />
        <TimeField label="Opens" value={values.openingTime} onChange={set('openingTime')} from="05:00" to="23:30" />
        <TimeField label="Closes" value={values.closingTime} onChange={set('closingTime')} from="05:30" to="23:59" error={errors.closingTime} />
        <TextField label="Hourly rate (USD)" icon="cash-outline" keyboardType="decimal-pad" value={values.hourlyRate} onChangeText={set('hourlyRate')} error={errors.hourlyRate} hint="0 = free to book" />
        <TextField label="Amenities" icon="list-outline" placeholder="Wi-Fi, Projector, Whiteboard" value={values.amenities} onChangeText={set('amenities')} hint="Separate with commas" />
        <SwitchRow label="Available for booking" description="Turn off during maintenance or closures" value={available} onChange={setAvailable} />
      </FormSection>
    </Screen>
  );
}
