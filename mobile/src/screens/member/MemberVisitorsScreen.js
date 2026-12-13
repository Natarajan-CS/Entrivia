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
import QRCode from 'react-native-qrcode-svg';

import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../services/api';
import { COLORS } from '../../theme/colors';

export default function MemberVisitorsScreen() {
  const { authRequest } = useAuth();

  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [qrVisitor, setQrVisitor] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [purpose, setPurpose] = useState('');

  const loadVisitors = useCallback(async () => {
    setError('');
    try {
      const res = await authRequest('get', '/visitors/me');
      if (Array.isArray(res.data)) {
        setVisitors(res.data);
      } else {
        setVisitors([]);
        setError('Unexpected response from server. Check your backend URL (port 8000).');
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [authRequest]);

  useEffect(() => {
    loadVisitors();
  }, [loadVisitors]);

  const handlePreRegister = async () => {
    if (!name.trim() || !phone.trim() || !purpose.trim()) {
      setError('Name, phone, and purpose are required.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const res = await authRequest('post', '/visitors/pre-register', {
        visitor_name: name.trim(),
        visitor_phone: phone.trim(),
        purpose: purpose.trim(),
        valid_hours: 24,
      });
      setAddOpen(false);
      setName('');
      setPhone('');
      setPurpose('');
      setQrVisitor(res.data);
      await loadVisitors();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDecision = async (visitorId, action) => {
    setSaving(true);
    setError('');
    try {
      await authRequest('post', `/visitors/${visitorId}/${action}`, {});
      await loadVisitors();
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
            onRefresh={loadVisitors}
            tintColor={COLORS.yellow}
          />
        }
      >
        <View style={styles.topRow}>
          <View>
            <Text style={styles.title}>Visitors</Text>
            <Text style={styles.subtitle}>Pre-register &amp; approve guests</Text>
          </View>
          <Pressable onPress={() => setAddOpen(true)} style={styles.addBtn}>
            <Text style={styles.addBtnText}>+ Pre-Register</Text>
          </Pressable>
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator color={COLORS.yellow} style={{ marginTop: 40 }} />
        ) : visitors.length === 0 ? (
          <Text style={styles.empty}>No visitors yet.</Text>
        ) : (
          visitors.map((visitor) => (
            <View key={visitor.visitor_id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.visitorName}>{visitor.visitor_name}</Text>
                <Text style={styles.statusText}>
                  {(visitor.status || 'pending').toUpperCase()}
                </Text>
              </View>
              <Text style={styles.meta}>
                {visitor.purpose} · {visitor.visitor_phone}
              </Text>
              {visitor.visitor_pass_code ? (
                <Text style={styles.passCode}>
                  Pass: {visitor.visitor_pass_code}
                </Text>
              ) : null}

              <View style={styles.btnRow}>
                {visitor.status === 'pending' ? (
                  <>
                    <Pressable
                      onPress={() => handleDecision(visitor.visitor_id, 'approve')}
                      disabled={saving}
                      style={styles.approveBtn}
                    >
                      <Text style={styles.approveText}>Approve</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => handleDecision(visitor.visitor_id, 'reject')}
                      disabled={saving}
                      style={styles.rejectBtn}
                    >
                      <Text style={styles.rejectText}>Decline</Text>
                    </Pressable>
                  </>
                ) : null}

                {visitor.status === 'approved' && visitor.visitor_pass_code ? (
                  <Pressable
                    onPress={() => setQrVisitor(visitor)}
                    style={styles.qrBtn}
                  >
                    <Text style={styles.qrBtnText}>View QR Pass</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={addOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Pre-Register Visitor</Text>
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
              placeholder="Purpose (e.g. Guest Visit)"
              placeholderTextColor={COLORS.muted}
              value={purpose}
              onChangeText={setPurpose}
            />
            <View style={styles.modalActions}>
              <Pressable onPress={() => setAddOpen(false)} style={styles.cancelBtn}>
                <Text style={{ color: COLORS.muted }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handlePreRegister}
                disabled={saving}
                style={styles.addBtn}
              >
                <Text style={styles.addBtnText}>
                  {saving ? 'Saving...' : 'Generate Pass'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(qrVisitor)} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { alignItems: 'center' }]}>
            <Text style={styles.modalTitle}>{qrVisitor?.visitor_name}</Text>
            <Text style={styles.meta}>{qrVisitor?.purpose}</Text>
            {qrVisitor?.visitor_pass_code ? (
              <View style={styles.qrFrame}>
                <QRCode value={qrVisitor.visitor_pass_code} size={180} />
              </View>
            ) : null}
            <Text style={styles.passCode}>{qrVisitor?.visitor_pass_code}</Text>
            <Pressable
              onPress={() => setQrVisitor(null)}
              style={[styles.addBtn, { marginTop: 14, width: '100%', alignItems: 'center' }]}
            >
              <Text style={styles.addBtnText}>Close</Text>
            </Pressable>
          </View>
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
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  visitorName: { color: COLORS.text, fontSize: 15.5, fontWeight: '800' },
  statusText: { color: COLORS.yellow, fontSize: 11, fontWeight: '800' },
  meta: { color: COLORS.muted, fontSize: 12.5, marginTop: 4 },
  passCode: { color: COLORS.yellow, fontSize: 12, fontWeight: '700', marginTop: 6 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  approveBtn: {
    backgroundColor: 'rgba(34,197,94,0.16)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  approveText: { color: COLORS.green, fontWeight: '700', fontSize: 12.5 },
  rejectBtn: {
    backgroundColor: 'rgba(248,113,113,0.16)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  rejectText: { color: COLORS.red, fontWeight: '700', fontSize: 12.5 },
  qrBtn: {
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  qrBtnText: { color: COLORS.yellow, fontWeight: '700', fontSize: 12.5 },
  empty: { color: COLORS.muted, textAlign: 'center', marginTop: 40 },
  errorBox: {
    backgroundColor: 'rgba(248,113,113,0.12)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { color: COLORS.red, fontSize: 12.5 },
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
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 12,
    marginTop: 6,
  },
  cancelBtn: { paddingHorizontal: 12, paddingVertical: 8 },
  qrFrame: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    marginVertical: 14,
  },
});
