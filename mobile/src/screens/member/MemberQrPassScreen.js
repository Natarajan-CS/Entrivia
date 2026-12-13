import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';

import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../services/api';
import { COLORS } from '../../theme/colors';

export default function MemberQrPassScreen() {
  const { authRequest } = useAuth();

  const [passData, setPassData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadPass = useCallback(async () => {
    setError('');
    try {
      const res = await authRequest('get', '/access-passes/me');
      if (res.data && typeof res.data === 'object' && res.data.pass_code) {
        setPassData(res.data);
      } else {
        setPassData(null);
        setError('Unexpected response from server. Check your backend URL (port 8000).');
      }
    } catch (err) {
      if (err?.response?.status === 404) {
        setPassData(null);
      } else {
        setError(extractErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  }, [authRequest]);

  useEffect(() => {
    loadPass();
  }, [loadPass]);

  const handleGenerate = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await authRequest('post', '/access-passes/me/generate', {
        expires_in_hours: 24,
      });
      setPassData(res.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleRevoke = () => {
    Alert.alert(
      'Revoke Access Pass',
      'This will immediately deactivate your current QR pass.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Revoke',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              const res = await authRequest('post', '/access-passes/me/revoke', {});
              setPassData(res.data);
            } catch (err) {
              setError(extractErrorMessage(err));
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadPass}
            tintColor={COLORS.yellow}
          />
        }
      >
        <Text style={styles.title}>Digital QR Pass</Text>
        <Text style={styles.subtitle}>
          Show this QR code to the security guard at the gate.
        </Text>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator color={COLORS.yellow} style={{ marginTop: 40 }} />
        ) : (
          <View style={styles.card}>
            {passData ? (
              <>
                <View
                  style={[
                    styles.statusChip,
                    {
                      backgroundColor:
                        passData.status === 'active'
                          ? 'rgba(34,197,94,0.14)'
                          : 'rgba(248,113,113,0.14)',
                    },
                  ]}
                >
                  <Text
                    style={{
                      color:
                        passData.status === 'active'
                          ? COLORS.green
                          : COLORS.red,
                      fontWeight: '800',
                      fontSize: 12,
                    }}
                  >
                    {(passData.status || 'unknown').toUpperCase()}
                  </Text>
                </View>

                {passData.status === 'active' && passData.pass_code ? (
                  <View style={styles.qrFrame}>
                    <QRCode value={String(passData.pass_code)} size={200} />
                  </View>
                ) : (
                  <Text style={styles.inactiveNotice}>
                    This pass is {passData.status || 'inactive'}. Generate a new pass below.
                  </Text>
                )}

                <Text style={styles.passCode}>{passData.pass_code || '—'}</Text>
                <Text style={styles.meta}>
                  Expires:{' '}
                  {passData.expires_at
                    ? new Date(passData.expires_at).toLocaleString()
                    : '—'}
                </Text>
              </>
            ) : (
              <Text style={styles.inactiveNotice}>
                No digital access pass generated yet.
              </Text>
            )}

            <Pressable
              onPress={handleGenerate}
              disabled={saving}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>
                {saving
                  ? 'Processing...'
                  : passData
                    ? 'Regenerate 24h QR Pass'
                    : 'Generate 24h QR Pass'}
              </Text>
            </Pressable>

            {passData?.status === 'active' ? (
              <Pressable
                onPress={handleRevoke}
                disabled={saving}
                style={styles.revokeBtn}
              >
                <Text style={styles.revokeBtnText}>Revoke Pass</Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 18, paddingBottom: 32 },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '800' },
  subtitle: { color: COLORS.muted, fontSize: 13, marginTop: 4, marginBottom: 18 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    alignItems: 'center',
  },
  statusChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    marginBottom: 18,
  },
  qrFrame: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 14,
    marginBottom: 16,
  },
  passCode: {
    color: COLORS.yellow,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  meta: {
    color: COLORS.muted,
    fontSize: 12,
    marginBottom: 18,
  },
  inactiveNotice: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
    marginVertical: 20,
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: COLORS.yellow,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: '#111111', fontWeight: '800', fontSize: 14 },
  revokeBtn: {
    width: '100%',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.4)',
  },
  revokeBtnText: { color: COLORS.red, fontWeight: '700', fontSize: 13.5 },
  errorBox: {
    backgroundColor: 'rgba(248,113,113,0.12)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { color: COLORS.red, fontSize: 12.5 },
});
