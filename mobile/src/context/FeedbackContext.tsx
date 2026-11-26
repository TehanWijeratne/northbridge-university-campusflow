import Ionicons from '@expo/vector-icons/Ionicons';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/primitives';
import { colors, fonts, radius, shadow, spacing, type } from '@/theme';

/**
 * App-wide toasts and confirmation dialogs. Implemented in JS (not Alert.alert) so they look
 * identical on iOS, Android and web, match the brand, and can include an optional text input
 * (e.g. an admin's rejection reason).
 */
type ToastType = 'success' | 'error' | 'info';
interface ConfirmOptions {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  input?: { placeholder: string; required?: boolean };
}
interface Feedback {
  toast: (message: string, type?: ToastType) => void;
  confirm: (opts: ConfirmOptions) => Promise<{ ok: boolean; text: string }>;
}

const Ctx = createContext<Feedback | null>(null);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toastState, setToast] = useState<{ message: string; type: ToastType; key: number } | null>(null);
  const [anim] = useState(() => new Animated.Value(0));
  const [dialog, setDialog] = useState<(ConfirmOptions & { resolve: (r: { ok: boolean; text: string }) => void }) | null>(null);
  const [text, setText] = useState('');

  const toast = useCallback((message: string, t: ToastType = 'success') => setToast({ message, type: t, key: Date.now() }), []);

  useEffect(() => {
    if (!toastState) return;
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
    const timer = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setToast(null));
    }, 2800);
    return () => clearTimeout(timer);
  }, [toastState, anim]);

  const confirm = useCallback((opts: ConfirmOptions) => new Promise<{ ok: boolean; text: string }>((resolve) => {
    setText('');
    setDialog({ ...opts, resolve });
  }), []);

  const close = (ok: boolean) => {
    dialog?.resolve({ ok, text: text.trim() });
    setDialog(null);
  };

  const icon = toastState?.type === 'error' ? 'alert-circle' : toastState?.type === 'info' ? 'information-circle' : 'checkmark-circle';
  const tint = toastState?.type === 'error' ? colors.danger : toastState?.type === 'info' ? colors.info : colors.success;

  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}
      {toastState && (
        <Animated.View
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          style={[
            styles.toast,
            { top: insets.top + 10, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }] },
          ]}
        >
          <Ionicons name={icon} size={20} color={tint} />
          <Text style={[type.bodyMedium, { flex: 1 }]}>{toastState.message}</Text>
        </Animated.View>
      )}
      <Modal visible={!!dialog} transparent animationType="fade" onRequestClose={() => close(false)}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => close(false)} accessibilityLabel="Dismiss" />
          <View style={styles.dialog} accessibilityViewIsModal>
            <View style={[styles.dialogIcon, { backgroundColor: dialog?.destructive ? colors.dangerSoft : colors.primarySoft }]}>
              <Ionicons name={dialog?.destructive ? 'warning-outline' : 'help-circle-outline'} size={26} color={dialog?.destructive ? colors.danger : colors.primary} />
            </View>
            <Text style={[type.h2, { textAlign: 'center' }]}>{dialog?.title}</Text>
            {!!dialog?.message && <Text style={[type.small, { textAlign: 'center', marginTop: 6 }]}>{dialog.message}</Text>}
            {dialog?.input && (
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder={dialog.input.placeholder}
                placeholderTextColor={colors.textMuted}
                multiline
                style={styles.dialogInput}
              />
            )}
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl }}>
              <Button title={dialog?.cancelText ?? 'Cancel'} variant="outline" onPress={() => close(false)} style={{ flex: 1 }} />
              <Button
                title={dialog?.confirmText ?? 'Confirm'}
                variant={dialog?.destructive ? 'danger' : 'primary'}
                disabled={!!dialog?.input?.required && !text.trim()}
                onPress={() => close(true)}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Ctx.Provider>
  );
}

export function useFeedback() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useFeedback must be used inside FeedbackProvider');
  return ctx;
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute', left: spacing.lg, right: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: 14, ...shadow.raised, zIndex: 999,
  },
  backdrop: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: spacing.xxl },
  dialog: { width: '100%', maxWidth: 380, backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xxl, ...shadow.raised },
  dialogIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: spacing.md },
  dialogInput: {
    marginTop: spacing.lg, minHeight: 80, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md,
    fontFamily: fonts.regular, fontSize: 14, color: colors.text, textAlignVertical: 'top',
  },
});
