import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../services/api';
import { COLORS } from '../../theme/colors';

export default function GuardLogsScreen() {
  const { authRequest } = useAuth();

  const [logs, setLogs] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setError('');
    try {
      const url =
        filter === 'checked_in'
          ? '/security-guard/entry-exit?status_filter=checked_in'
          : '/security-guard/entry-exit';
      const res = await authRequest('get', url);
      setLogs(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [authRequest, filter]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleCheckOut = async (logId) => {
    setSaving(true);
    setError('');
    try {
      await authRequest('post', `/security-guard/entry-exit/${logId}/check-out`, {});
      await loadLogs();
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
            onRefresh={loadLogs}
            tintColor={COLORS.yellow}
          />
        }
      >
        <Text style={styles.title}>Gate Entry / Exit Logs</Text>

        <View style={styles.tabRow}>
          {[
            ['all', 'All Logs'],
            ['checked_in', 'Checked In Now'],
          ].map(([key, label]) => (
            <Pressable
              key={key}
              onPress={() => setFilter(key)}
              style={[styles.tabBtn, filter === key && styles.tabActive]}
            >
              <Text
                style={[styles.tabText, filter === key && styles.tabTextActive]}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {loading ? (
          <ActivityIndicator color={COLORS.yellow} style={{ marginTop: 40 }} />
        ) : logs.length === 0 ? (
          <Text style={styles.empty}>No gate logs found.</Text>
        ) : (
          logs.map((log) => (
            <View key={log.log_id} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.name}>
                  {log.subject_name} ({log.subject_type.toUpperCase()})
                </Text>
                <Text
                  style={{
                    color:
                      log.status === 'checked_in' ? COLORS.green : COLORS.muted,
                    fontSize: 11,
                    fontWeight: '800',
                  }}
                >
                  {log.status.toUpperCase()}
                </Text>
              </View>
              <Text style={styles.meta}>
                Entry: {new Date(log.entry_time).toLocaleString()}
              </Text>
              {log.exit_time ? (
                <Text style={styles.meta}>
                  Exit: {new Date(log.exit_time).toLocaleString()}
                </Text>
              ) : null}

              {log.status === 'checked_in' ? (
                <Pressable
                  onPress={() => handleCheckOut(log.log_id)}
                  disabled={saving}
                  style={styles.checkoutBtn}
                >
                  <Text style={styles.checkoutText}>Check Out</Text>
                </Pressable>
              ) : null}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 18, paddingBottom: 32 },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '800', marginBottom: 14 },
  tabRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  tabBtn: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tabActive: { backgroundColor: COLORS.yellow, borderColor: COLORS.yellow },
  tabText: { color: COLORS.muted, fontWeight: '700', fontSize: 13 },
  tabTextActive: { color: '#111111' },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    marginBottom: 10,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { color: COLORS.text, fontSize: 14.5, fontWeight: '800', flex: 1 },
  meta: { color: COLORS.muted, fontSize: 12, marginTop: 4 },
  checkoutBtn: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.yellow,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  checkoutText: { color: COLORS.yellow, fontWeight: '700', fontSize: 12.5 },
  empty: { color: COLORS.muted, textAlign: 'center', marginTop: 40 },
  errorText: { color: COLORS.red, marginBottom: 12 },
});
