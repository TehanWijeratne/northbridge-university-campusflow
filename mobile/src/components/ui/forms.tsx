import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useMemo, useState, type ReactNode } from 'react';
import {
  FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { LocalImage } from '@/api/client';
import { addDays, dayShort, formatDate, formatTime, fromISODate, hhmm, minutes, monthShort, toISODate } from '@/lib/format';
import { colors, fonts, radius, shadow, spacing, type, university } from '@/theme';
import { Button, Chip, type IconName } from './primitives';

/** 'university' = the filled, navy-accented look used on the sign-in / sign-up screens. */
export type FieldVariant = 'default' | 'university';

// ---------- Field wrapper ----------
function Field({ label, error, hint, children, required, variant = 'default' }: { label?: string; error?: string; hint?: string; children: ReactNode; required?: boolean; variant?: FieldVariant }) {
  return (
    <View>
      {!!label && (
        <Text style={[type.label, { marginBottom: 6 }, variant === 'university' && styles.uniLabel]}>
          {label}
          {required && <Text style={{ color: colors.danger }}> *</Text>}
        </Text>
      )}
      {children}
      {error ? (
        <View style={styles.errorRow} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={13} color={colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : hint ? (
        <Text style={[type.caption, { marginTop: 4 }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

// ---------- Text input ----------
export function TextField({ label, error, hint, icon, required, secure, multiline, style, variant = 'default', ...props }: TextInputProps & {
  label?: string; error?: string; hint?: string; icon?: IconName; required?: boolean; secure?: boolean; variant?: FieldVariant;
}) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const uni = variant === 'university';
  return (
    <Field label={label} error={error} hint={hint} required={required} variant={variant}>
      <View style={[styles.input, uni && styles.uniInput, multiline && { minHeight: 110, alignItems: 'flex-start', paddingVertical: 12 }, focused && (uni ? styles.uniFocused : styles.inputFocused), !!error && styles.inputError]}>
        {icon && <Ionicons name={icon} size={18} color={focused ? (uni ? university.navy : colors.primary) : colors.textMuted} style={multiline ? { marginTop: 2 } : undefined} />}
        <TextInput
          placeholderTextColor={colors.textMuted}
          {...props}
          accessibilityLabel={label ?? props.placeholder}
          multiline={multiline}
          secureTextEntry={secure && hidden}
          onFocus={(e) => { setFocused(true); props.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); props.onBlur?.(e); }}
          style={[styles.inputText, multiline && { textAlignVertical: 'top', minHeight: 86 }, style]}
        />
        {secure && (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} accessibilityRole="button" accessibilityLabel={hidden ? 'Show password' : 'Hide password'}>
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={19} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
    </Field>
  );
}

// ---------- Bottom sheet ----------
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <View style={styles.grabber} />
        <View style={styles.sheetHeader}>
          <Text style={type.h2}>{title}</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </Pressable>
        </View>
        {children}
      </View>
    </Modal>
  );
}

// ---------- Trigger that looks like an input ----------
function PickerTrigger({ icon, text, placeholder, onPress, error, variant = 'default' }: { icon: IconName; text?: string; placeholder: string; onPress: () => void; error?: string; variant?: FieldVariant }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[styles.input, variant === 'university' && styles.uniInput, !!error && styles.inputError]}>
      <Ionicons name={icon} size={18} color={colors.textMuted} />
      <Text style={[styles.inputText, !text && { color: colors.textMuted }]} numberOfLines={1}>{text || placeholder}</Text>
      <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

// ---------- Select ----------
export interface Option { value: string; label: string; subtitle?: string }

export function SelectField({ label, value, options, onChange, placeholder = 'Select…', error, required, icon = 'list-outline', searchable, hint, variant = 'default' }: {
  label?: string; value: string; options: (Option | string)[]; onChange: (v: string) => void; placeholder?: string; error?: string;
  required?: boolean; icon?: IconName; searchable?: boolean; hint?: string; variant?: FieldVariant;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const opts = useMemo(() => options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o)), [options]);
  const filtered = q ? opts.filter((o) => `${o.label} ${o.subtitle ?? ''}`.toLowerCase().includes(q.toLowerCase())) : opts;
  const current = opts.find((o) => o.value === value);
  return (
    <Field label={label} error={error} required={required} hint={hint} variant={variant}>
      <PickerTrigger icon={icon} text={current?.label} placeholder={placeholder} onPress={() => setOpen(true)} error={error} variant={variant} />
      <Sheet visible={open} onClose={() => setOpen(false)} title={label ?? 'Select'}>
        {searchable && (
          <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
            <TextField icon="search" placeholder="Search…" value={q} onChangeText={setQ} autoCorrect={false} />
          </View>
        )}
        <FlatList
          data={filtered}
          keyExtractor={(o) => o.value}
          style={{ maxHeight: 420 }}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<Text style={[type.small, { padding: spacing.lg }]}>No matches</Text>}
          renderItem={({ item }) => {
            const selected = item.value === value;
            return (
              <Pressable
                onPress={() => { onChange(item.value); setOpen(false); setQ(''); }}
                style={({ pressed }) => [styles.option, pressed && { backgroundColor: colors.surfaceAlt }]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[type.bodyMedium, selected && { color: colors.primary }]}>{item.label}</Text>
                  {!!item.subtitle && <Text style={type.small}>{item.subtitle}</Text>}
                </View>
                {selected && <Ionicons name="checkmark-circle" size={22} color={colors.primary} />}
              </Pressable>
            );
          }}
        />
      </Sheet>
    </Field>
  );
}

/** Inline single choice as chips - good for 2-6 options. */
export function ChoiceField({ label, options, value, onChange, error, required }: { label?: string; options: string[]; value: string; onChange: (v: string) => void; error?: string; required?: boolean }) {
  return (
    <Field label={label} error={error} required={required}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {options.map((o) => <Chip key={o} label={o} selected={o === value} onPress={() => onChange(o)} />)}
      </View>
    </Field>
  );
}

export function SwitchRow({ label, description, value, onChange }: { label: string; description?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }} style={styles.switchRow}>
      <View style={{ flex: 1 }}>
        <Text style={type.bodyMedium}>{label}</Text>
        {!!description && <Text style={type.small}>{description}</Text>}
      </View>
      <View style={[styles.switchTrack, value && { backgroundColor: colors.primary }]}>
        <View style={[styles.switchThumb, value && { transform: [{ translateX: 20 }] }]} />
      </View>
    </Pressable>
  );
}

// ---------- Date picker (custom month calendar) ----------
export function DateField({ label, value, onChange, error, required, minDate, hint }: {
  label?: string; value: string; onChange: (v: string) => void; error?: string; required?: boolean; minDate?: string; hint?: string;
}) {
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(() => (value ? fromISODate(value) : new Date()));
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const days = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(first.getDay()).fill(null), ...Array.from({ length: days }, (_, i) => toISODate(new Date(cursor.getFullYear(), cursor.getMonth(), i + 1)))];

  return (
    <Field label={label} error={error} required={required} hint={hint}>
      <PickerTrigger icon="calendar-outline" text={value ? formatDate(value, { weekday: true, year: true }) : ''} placeholder="Choose a date" onPress={() => setOpen(true)} error={error} />
      <Sheet visible={open} onClose={() => setOpen(false)} title={label ?? 'Choose a date'}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <View style={styles.monthNav}>
            <Pressable accessibilityLabel="Previous month" onPress={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))} hitSlop={10}>
              <Ionicons name="chevron-back" size={22} color={colors.primary} />
            </Pressable>
            <Text style={type.h3}>{monthShort(cursor)} {cursor.getFullYear()}</Text>
            <Pressable accessibilityLabel="Next month" onPress={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))} hitSlop={10}>
              <Ionicons name="chevron-forward" size={22} color={colors.primary} />
            </Pressable>
          </View>
          <View style={styles.weekRow}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <Text key={i} style={styles.weekLabel}>{d}</Text>)}
          </View>
          <View style={styles.grid}>
            {cells.map((iso, i) => {
              if (!iso) return <View key={`e${i}`} style={styles.cell} />;
              const disabled = !!minDate && iso < minDate;
              const selected = iso === value;
              const today = iso === toISODate(new Date());
              return (
                <Pressable
                  key={iso}
                  disabled={disabled}
                  onPress={() => { onChange(iso); setOpen(false); }}
                  style={styles.cell}
                  accessibilityRole="button"
                  accessibilityLabel={formatDate(iso, { weekday: true, year: true })}
                  accessibilityState={{ selected, disabled }}
                >
                  <View style={[styles.cellInner, selected && { backgroundColor: colors.primary }, today && !selected && { borderWidth: 1, borderColor: colors.primary }]}>
                    <Text style={[type.bodyMedium, disabled && { color: colors.textMuted, opacity: 0.5 }, selected && { color: '#fff' }]}>{fromISODate(iso).getDate()}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Sheet>
    </Field>
  );
}

// ---------- Time picker (list of slots) ----------
export function TimeField({ label, value, onChange, error, required, from = '06:00', to = '23:00', step = 30 }: {
  label?: string; value: string; onChange: (v: string) => void; error?: string; required?: boolean; from?: string; to?: string; step?: number;
}) {
  const slots = useMemo(() => {
    const out: Option[] = [];
    for (let m = minutes(from); m <= minutes(to); m += step) out.push({ value: hhmm(m), label: formatTime(hhmm(m)) });
    return out;
  }, [from, to, step]);
  return <SelectField label={label} value={value} onChange={onChange} options={slots} placeholder="Choose a time" icon="time-outline" error={error} required={required} />;
}

// ---------- Horizontal week strip ----------
export function DateStrip({ value, onChange, days = 14, start = new Date(), marked }: { value: string; onChange: (v: string) => void; days?: number; start?: Date; marked?: Set<string> }) {
  const list = useMemo(() => Array.from({ length: days }, (_, i) => addDays(start, i)), [days, start]);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}>
      {list.map((d) => {
        const iso = toISODate(d);
        const selected = iso === value;
        return (
          <Pressable
            key={iso}
            onPress={() => onChange(iso)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={formatDate(iso, { weekday: true })}
            style={[styles.dayPill, selected && styles.dayPillActive]}
          >
            <Text style={[styles.dayName, selected && { color: colors.primaryMuted }]}>{dayShort(d)}</Text>
            <Text style={[styles.dayNum, selected && { color: '#fff' }]}>{d.getDate()}</Text>
            <View style={[styles.dayDot, { backgroundColor: marked?.has(iso) ? (selected ? colors.accent : colors.primary) : 'transparent' }]} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

// ---------- Image pickers ----------
async function pickImages(multiple: boolean, remaining = 1): Promise<LocalImage[]> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error('Allow photo access in Settings to attach images.');
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: !multiple,
    allowsMultipleSelection: multiple,
    selectionLimit: remaining,
    quality: 0.7,
  });
  if (result.canceled) return [];
  return result.assets.map((a) => ({ uri: a.uri, name: a.fileName, mimeType: a.mimeType }));
}

export function ImageField({ label, imageUri, onPick, onError, shape = 'wide' }: {
  label?: string; imageUri?: string | null; onPick: (img: LocalImage) => void; onError?: (msg: string) => void; shape?: 'wide' | 'round';
}) {
  const choose = async () => {
    try {
      const [img] = await pickImages(false);
      if (img) onPick(img);
    } catch (e) {
      onError?.((e as Error).message);
    }
  };
  if (shape === 'round') {
    return (
      <Pressable onPress={choose} accessibilityRole="button" accessibilityLabel="Change photo" style={{ alignSelf: 'center', alignItems: 'center' }}>
        <View style={styles.roundImage}>
          {imageUri ? <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <Ionicons name="person" size={40} color={colors.primaryMuted} />}
          <View style={styles.cameraBadge}><Ionicons name="camera" size={15} color="#fff" /></View>
        </View>
        {!!label && <Text style={[type.smallMedium, { color: colors.primary, marginTop: spacing.sm }]}>{label}</Text>}
      </Pressable>
    );
  }
  return (
    <Field label={label}>
      <Pressable onPress={choose} accessibilityRole="button" accessibilityLabel={imageUri ? 'Change image' : 'Add image'} style={styles.wideImage}>
        {imageUri ? (
          <>
            <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
            <View style={styles.changeTag}><Ionicons name="camera" size={14} color="#fff" /><Text style={styles.changeTagText}>Change</Text></View>
          </>
        ) : (
          <>
            <Ionicons name="image-outline" size={30} color={colors.primary} />
            <Text style={[type.smallMedium, { color: colors.primary, marginTop: 6 }]}>Upload a photo</Text>
            <Text style={type.caption}>JPEG, PNG or WEBP · up to 5 MB</Text>
          </>
        )}
      </Pressable>
    </Field>
  );
}

export function MultiImageField({ label, images, onChange, max = 3, onError, existing = 0 }: {
  label?: string; images: LocalImage[]; onChange: (imgs: LocalImage[]) => void; max?: number; onError?: (m: string) => void; existing?: number;
}) {
  const remaining = max - existing - images.length;
  const add = async () => {
    try {
      const picked = await pickImages(true, remaining);
      onChange([...images, ...picked].slice(0, max - existing));
    } catch (e) {
      onError?.((e as Error).message);
    }
  };
  return (
    <Field label={label} hint={`Up to ${max} photos · 5 MB each`}>
      <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
        {images.map((img, i) => (
          <View key={img.uri} style={styles.thumb}>
            <Image source={{ uri: img.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
            <Pressable onPress={() => onChange(images.filter((_, j) => j !== i))} style={styles.thumbRemove} accessibilityRole="button" accessibilityLabel="Remove photo" hitSlop={6}>
              <Ionicons name="close" size={14} color="#fff" />
            </Pressable>
          </View>
        ))}
        {remaining > 0 && (
          <Pressable onPress={add} style={[styles.thumb, styles.thumbAdd]} accessibilityRole="button" accessibilityLabel="Add photo">
            <Ionicons name="camera-outline" size={24} color={colors.primary} />
            <Text style={[type.caption, { color: colors.primary }]}>Add</Text>
          </Pressable>
        )}
      </View>
    </Field>
  );
}

// ---------- Filters: one button that opens a sheet, so secondary filters don't stack above the list ----------
export interface FilterGroup { label: string; value: string; options: (Option | string)[]; onChange: (v: string) => void; anyLabel?: string }

/** A chip that opens the filter sheet; shows how many filters are active. Sits first in a ChipRow. */
export function FilterButton({ groups, title = 'Filters' }: { groups: FilterGroup[]; title?: string }) {
  const [open, setOpen] = useState(false);
  const active = groups.filter((g) => g.value !== '').length;
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={active ? `${title}, ${active} active` : title}
        hitSlop={{ top: 4, bottom: 4 }}
        style={({ pressed }) => [styles.filterBtn, active > 0 && styles.filterBtnActive, pressed && { opacity: 0.8 }]}
      >
        <Ionicons name="options-outline" size={16} color={active ? colors.primary : colors.textSecondary} />
        <Text style={[styles.filterBtnText, active > 0 && { color: colors.primary }]}>{title}</Text>
        {active > 0 && <View style={styles.filterCount}><Text style={styles.filterCountText}>{active}</Text></View>}
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={title}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.xl, paddingBottom: spacing.lg }}>
          {groups.map((g) => {
            const opts = g.options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
            return (
              <View key={g.label} style={{ gap: spacing.sm }}>
                <Text style={type.label}>{g.label}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                  <Chip label={g.anyLabel ?? 'Any'} selected={g.value === ''} onPress={() => g.onChange('')} />
                  {opts.map((o) => <Chip key={o.value} label={o.label} selected={g.value === o.value} onPress={() => g.onChange(o.value)} />)}
                </View>
              </View>
            );
          })}
        </ScrollView>
        <View style={styles.filterFooter}>
          <Button title="Clear all" variant="ghost" full={false} disabled={!active} onPress={() => groups.forEach((g) => g.onChange(''))} style={{ flex: 1 }} />
          <Button title="Show results" onPress={() => setOpen(false)} full={false} style={{ flex: 2 }} />
        </View>
      </Sheet>
    </>
  );
}

export function FormSection({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={styles.formSection}>
      {!!title && <Text style={[type.h3, { marginBottom: spacing.xs }]}>{title}</Text>}
      {children}
    </View>
  );
}

export { Button };

const styles = StyleSheet.create({
  input: {
    minHeight: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: 14,
  },
  inputFocused: { borderColor: colors.primary, backgroundColor: colors.surface, boxShadow: '0 0 0 3px rgba(15,34,61,0.12)' },
  inputError: { borderColor: colors.danger },
  uniLabel: { color: university.navy, fontFamily: fonts.medium },
  uniInput: { minHeight: 50, borderRadius: 12, backgroundColor: university.field, borderColor: university.fieldBorder },
  uniFocused: { borderColor: university.navy, backgroundColor: colors.surface, boxShadow: '0 0 0 3px rgba(15,34,61,0.10)' },
  inputText: { flex: 1, minWidth: 0, fontFamily: fonts.regular, fontSize: 14, color: colors.text, paddingVertical: 10 },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5 },
  errorText: { fontFamily: fonts.medium, fontSize: 12, color: colors.danger, flex: 1 },
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: spacing.sm, maxHeight: '85%', ...shadow.raised },
  grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center', marginBottom: spacing.sm },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  option: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  weekRow: { flexDirection: 'row' },
  weekLabel: { flex: 1, textAlign: 'center', fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted, paddingVertical: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingBottom: spacing.lg },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, padding: 3 },
  cellInner: { flex: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  switchTrack: { width: 48, height: 28, borderRadius: 14, backgroundColor: colors.border, padding: 3 },
  switchThumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', ...shadow.card },
  dayPill: { width: 54, paddingVertical: 10, borderRadius: radius.md, alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  dayPillActive: { backgroundColor: colors.primary, borderColor: colors.primary, ...shadow.card },
  dayName: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary },
  dayNum: { fontFamily: fonts.semibold, fontSize: 17, color: colors.text, marginTop: 2 },
  dayDot: { width: 5, height: 5, borderRadius: 3, marginTop: 4 },
  roundImage: { width: 104, height: 104, borderRadius: 52, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  cameraBadge: { position: 'absolute', bottom: 2, right: 2, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.surface },
  wideImage: {
    height: 170, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primaryMuted,
    backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  changeTag: { position: 'absolute', right: 10, bottom: 10, flexDirection: 'row', gap: 4, alignItems: 'center', backgroundColor: 'rgba(29,23,48,0.65)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  changeTagText: { color: '#fff', fontFamily: fonts.medium, fontSize: 12 },
  thumb: { width: 88, height: 88, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.primarySoft },
  thumbAdd: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primaryMuted },
  thumbRemove: { position: 'absolute', top: 5, right: 5, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(29,23,48,0.7)', alignItems: 'center', justifyContent: 'center' },
  filterBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: radius.pill,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  filterBtnActive: { backgroundColor: colors.primarySoft, borderColor: colors.primaryMuted },
  filterBtnText: { fontFamily: fonts.medium, fontSize: 13, color: colors.textSecondary },
  filterCount: { minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  filterCountText: { color: colors.textOnPrimary, fontFamily: fonts.semibold, fontSize: 11 },
  filterFooter: { flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
  formSection: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.lg, ...shadow.card },
});
