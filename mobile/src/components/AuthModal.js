import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { authApi, getErrorMessage } from '../lib/api';
import { setAuthSession } from '../lib/session';
import { colors, PrimaryButton, styles as ui } from './ui';

const AuthModal = ({ visible, onClose, onAuthenticated }) => {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) setError('');
  }, [visible, mode]);

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const payload = mode === 'register' ? { name, email, password } : { email, password };
      const data =
        mode === 'register' ? await authApi.register(payload) : await authApi.login(payload);
      await setAuthSession(data);
      onAuthenticated?.(data.user);
      onClose?.();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not sign in. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      testID="auth-modal"
    >
      <View style={styles.backdrop}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.center}
        >
          <View
            accessibilityRole="dialog"
            accessibilityLabel={mode === 'register' ? 'Create account' : 'Sign in'}
            testID="auth-dialog"
            style={styles.sheet}
          >
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
              <Text style={styles.title}>
                {mode === 'register' ? 'Create your account' : 'Sign in'}
              </Text>
              <Text style={styles.subtitle}>
                Keep your budget, goals and game progress tied to your account.
              </Text>

              <View style={styles.tabs} role="tablist" accessibilityRole="tablist">
                {[
                  ['login', 'Sign in'],
                  ['register', 'Create account'],
                ].map(([value, label]) => (
                  <TouchableOpacity
                    key={value}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: mode === value }}
                    accessibilityLabel={label}
                    testID={`auth-tab-${value}`}
                    onPress={() => setMode(value)}
                    style={[styles.tab, mode === value && styles.tabActive]}
                  >
                    <Text style={[styles.tabText, mode === value && styles.tabTextActive]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {error ? (
                <View accessibilityRole="alert" style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {mode === 'register' ? (
                <View style={styles.field}>
                  <Text style={styles.label}>Your name</Text>
                  <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="Your name"
                    placeholderTextColor="#64748B"
                    accessibilityLabel="Your name"
                    testID="auth-name"
                    autoComplete="name"
                    maxLength={60}
                  />
                </View>
              ) : null}

              <View style={styles.field}>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor="#64748B"
                  accessibilityLabel="Email"
                  testID="auth-email"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>
                  Password{mode === 'register' ? ' (at least 8 characters)' : ''}
                </Text>
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Password"
                  placeholderTextColor="#64748B"
                  accessibilityLabel="Password"
                  testID="auth-password"
                  secureTextEntry
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  onSubmitEditing={submit}
                />
              </View>

              <PrimaryButton
                title={busy ? 'Please wait...' : mode === 'register' ? 'Create account' : 'Sign in'}
                onPress={submit}
                loading={busy}
                style={styles.submit}
                testID="auth-submit"
              />
              <TouchableOpacity
                accessibilityRole="button"
                onPress={onClose}
                style={styles.cancel}
                testID="auth-cancel"
              >
                <Text style={styles.cancelText}>Maybe later</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  sheet: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
  },
  content: { paddingBottom: 4 },
  title: { fontSize: 21, fontWeight: '800', color: colors.ink },
  subtitle: { fontSize: 13, color: colors.muted, marginTop: 6, lineHeight: 19, marginBottom: 16 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tab: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  tabActive: {
    backgroundColor: colors.surface,
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: { fontSize: 13, fontWeight: '600', color: colors.muted },
  tabTextActive: { color: colors.primary, fontWeight: '700' },
  errorBox: { backgroundColor: '#FEF2F2', borderRadius: 10, padding: 10, marginBottom: 12 },
  errorText: { color: '#991B1B', fontSize: 13, lineHeight: 18 },
  field: { marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '700', color: colors.slate, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  submit: { marginTop: 6 },
  cancel: { alignItems: 'center', paddingVertical: 12 },
  cancelText: { fontSize: 13, fontWeight: '600', color: colors.muted },
});

export default AuthModal;
