import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../context/AuthContext';
import { extractErrorMessage, getApiUrl, setApiUrl } from '../services/api';
import { COLORS } from '../theme/colors';

const ROLES = [
  { key: 'employee', label: 'Employee', icon: 'briefcase-outline' },
  { key: 'resident', label: 'Resident', icon: 'home-outline' },
  { key: 'security_guard', label: 'Guard', icon: 'shield-checkmark-outline' },
];

export default function LoginScreen() {
  const { login } = useAuth();

  const [role, setRole] = useState('employee');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [serverModal, setServerModal] = useState(false);
  const [serverInput, setServerInput] = useState(getApiUrl());

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await login(role, email, password);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSaveServerUrl = async () => {
    await setApiUrl(serverInput);
    setServerModal(false);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.brand}>
                Entrivia<Text style={styles.brandDot}>.</Text>
              </Text>
              <Text style={styles.subtitle}>
                Smart Gate Pass &amp; Visitor Access
              </Text>
            </View>

            <Pressable
              onPress={() => {
                setServerInput(getApiUrl());
                setServerModal(true);
              }}
              style={styles.serverButton}
            >
              <Ionicons
                name="server-outline"
                size={18}
                color={COLORS.yellow}
              />
            </Pressable>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Sign In</Text>
            <Text style={styles.cardHint}>
              Select your role and sign in with your Entrivia account.
            </Text>

            <View style={styles.roleRow}>
              {ROLES.map((item) => {
                const active = role === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => {
                      setRole(item.key);
                      setError('');
                    }}
                    style={[
                      styles.rolePill,
                      active && styles.rolePillActive,
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={16}
                      color={active ? '#111111' : COLORS.muted}
                    />
                    <Text
                      style={[
                        styles.roleText,
                        active && styles.roleTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              placeholder="name@organization.com"
              placeholderTextColor={COLORS.muted}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setError('');
              }}
            />

            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                style={[styles.input, { flex: 1, marginBottom: 0, borderWidth: 0 }]}
                placeholder="Enter your password"
                placeholderTextColor={COLORS.muted}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setError('');
                }}
              />
              <Pressable
                onPress={() => setShowPassword((prev) => !prev)}
                style={styles.eyeBtn}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color={COLORS.muted}
                />
              </Pressable>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleLogin}
              disabled={loading}
              style={[styles.submitBtn, loading && { opacity: 0.7 }]}
            >
              {loading ? (
                <ActivityIndicator color="#111111" />
              ) : (
                <Text style={styles.submitText}>Sign In</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={serverModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Backend API URL</Text>
            <Text style={styles.modalHint}>
              Use http://10.0.2.2:8000 for Android Emulator or your PC&apos;s
              LAN IP (e.g. http://192.168.1.10:8000) on a physical device.
            </Text>
            <TextInput
              style={styles.input}
              value={serverInput}
              onChangeText={setServerInput}
              autoCapitalize="none"
              placeholder="http://192.168.1.10:8000"
              placeholderTextColor={COLORS.muted}
            />
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setServerModal(false)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveServerUrl}
                style={styles.saveBtn}
              >
                <Text style={styles.saveText}>Save URL</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  brand: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text,
  },
  brandDot: {
    color: COLORS.yellow,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 2,
  },
  serverButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  cardHint: {
    fontSize: 12.5,
    color: COLORS.muted,
    marginTop: 4,
    marginBottom: 18,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  rolePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.elevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rolePillActive: {
    backgroundColor: COLORS.yellow,
    borderColor: COLORS.yellow,
  },
  roleText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.muted,
  },
  roleTextActive: {
    color: '#111111',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.muted,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.elevated,
    color: COLORS.text,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    marginBottom: 14,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.elevated,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  eyeBtn: {
    paddingHorizontal: 12,
  },
  errorBox: {
    backgroundColor: 'rgba(248,113,113,0.12)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    color: COLORS.red,
    fontSize: 12.5,
    fontWeight: '600',
  },
  submitBtn: {
    backgroundColor: COLORS.yellow,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: {
    color: '#111111',
    fontSize: 15,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  modalHint: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 6,
    marginBottom: 14,
    lineHeight: 18,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  cancelText: {
    color: COLORS.muted,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: COLORS.yellow,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  saveText: {
    color: '#111111',
    fontWeight: '800',
  },
});
