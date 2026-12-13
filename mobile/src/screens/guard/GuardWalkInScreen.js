import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../services/api';
import { COLORS } from '../../theme/colors';

export default function GuardWalkInScreen() {
  const { authRequest } = useAuth();

  const [visitors, setVisitors] = useState([]);
  const [hosts, setHosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [purpose, setPurpose] = useState('');
  const [hostId, setHostId] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [visRes, hostRes] = await Promise.all([
        authRequest('get', '/security-guard/visitors'),
        authRequest('get', '/visitors/hosts'),
      ]);
      setVisitors(Array.isArray(visRes.data) ? visRes.data : []);
      setHosts(Array.isArray(hostRes.data) ? hostRes.data : []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [authRequest]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRegister = async () => {
    if (!name.trim() || !phone.trim() || !purpose.trim() || !hostId) {
      setError('All fields including host are required.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await authRequest('post', '/security-guard/visitors/walk-in', {
        visitor_name: name.trim(),
        visitor_phone: phone.trim(),
        purpose: purpose.trim(),
        host_user_id: hostId,
        valid_hours: 12,
      });
      setAddOpen(false);
      setName('');
      setPhone('');
      setPurpose('');
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadData}
            tintColor={COLORS.yellow}
          />
        }
      >
        <View style={styles.topRow}>
          <View>
            <Text style={styles.title}>Visitors</Text>
            <Text style={styles.subtitle}>Walk-in &amp; expected guests</Text>
          </View>
          <Pressable
            onPress={() => {
              setHostId(hosts[0]?.user_id || '');
              setAddOpen(true);
            }}
            style={styles.addBtn}
          >
            <Text style={styles.addBtnText}>+ Walk-In</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {loading ? (
          <ActivityIndicator color={COLORS.yellow} style={{ marginTop: 40 }} />
        ) : visitors.length === 0 ? (
          <Text style={styles.empty}>No visitors recorded yet.</Text>
        ) : (
          visitors.map((visitor) => (
            <View key={visitor.visitor_id} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.name}>{visitor.visitor_name}</Text>
                <Text style={styles.status}>{visitor.status.toUpperCase()}</Text>
              </View>
              <Text style={styles.meta}>
                Host: {visitor.host_name}
                {visitor.host_detail ? ` (${visitor.host_detail})` : ''}
              </Text>
              <Text style={styles.meta}>
                {visitor.purpose} · {visitor.visitor_phone}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={addOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalCard}>
            <Text style={styles.modalTitle}>Register Walk-In Visitor</Text>

            <TextInput
              style={styles.input}
              placeholder="Visitor Name"
              placeholderTextColor={COLORS.muted}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="Phone Number"
              placeholderTextColor={COLORS.muted}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
            <TextInput
              style={styles.input}
              placeholder="Purpose (e.g. Delivery, Guest)"
              placeholderTextColor={COLORS.muted}
              value={purpose}
              onChangeText={setPurpose}
            />

            <Text style={styles.label}>Select Host</Text>
            <ScrollView style={styles.hostList} nestedScrollEnabled>
              {hosts.map((host) => {
                const selected = host.user_id === hostId;
                return (
                  <Pressable
                    key={host.user_id}
                    onPress={() => setHostId(host.user_id)}
                    style={[
                      styles.hostItem,
                      selected && styles.hostItemSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.hostName,
                        selected && { color: '#111111' },
                      ]}
                    >
                      {host.full_name} ({host.code})
                    </Text>
                    {host.detail ? (
                      <Text
                        style={[
                          styles.hostDetail,
                          selected && { color: '#222222' },
                        ]}
                      >
                        {host.detail}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable onPress={() => setAddOpen(false)} style={styles.cancelBtn}>
                <Text style={{ color: COLORS.muted }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleRegister}
                disabled={saving}
                style={styles.addBtn}
              >
                <Text style={styles.addBtnText}>
                  {saving ? 'Submitting...' : 'Submit Walk-In'}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 18, paddingBottom: 32 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '800' },
  subtitle: { color: COLORS.muted, fontSize: 12.5, marginTop: 2 },
  addBtn: {
    backgroundColor: COLORS.yellow,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  addBtnText: { color: '#111111', fontWeight: '800', fontSize: 13 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    marginBottom: 10,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { color: COLORS.text, fontSize: 15, fontWeight: '800' },
  status: { color: COLORS.yellow, fontSize: 11, fontWeight: '800' },
  meta: { color: COLORS.muted, fontSize: 12, marginTop: 4 },
  empty: { color: COLORS.muted, textAlign: 'center', marginTop: 40 },
  errorText: { color: COLORS.red, marginBottom: 12 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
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
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },
  label: { color: COLORS.muted, fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: {
    backgroundColor: COLORS.elevated,
    color: COLORS.text,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 12,
  },
  hostList: { maxHeight: 160, marginBottom: 14 },
  hostItem: {
    backgroundColor: COLORS.elevated,
    borderRadius: 9,
    padding: 10,
    marginBottom: 6,
  },
  hostItemSelected: { backgroundColor: COLORS.yellow },
  hostName: { color: COLORS.text, fontSize: 13, fontWeight: '700' },
  hostDetail: { color: COLORS.muted, fontSize: 11.5, marginTop: 2 },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 12,
  },
  cancelBtn: { paddingHorizontal: 12, paddingVertical: 8 },
});
