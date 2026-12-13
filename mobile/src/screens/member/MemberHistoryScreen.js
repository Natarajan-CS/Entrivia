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

export default function MemberHistoryScreen() {
  const { authRequest } = useAuth();

  const [tab, setTab] = useState('logs');
  const [logs, setLogs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [logsRes, notifRes] = await Promise.all([
        authRequest('get', '/entry-exit/me'),
        authRequest('get', '/notifications/me'),
      ]);
      setLogs(Array.isArray(logsRes.data) ? logsRes.data : []);
      setNotifications(Array.isArray(notifRes.data) ? notifRes.data : []);
      if (!Array.isArray(logsRes.data) || !Array.isArray(notifRes.data)) {
        setError('Unexpected response from server. Check your backend URL (port 8000).');
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [authRequest]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const markRead = async (id) => {
    try {
      await authRequest('post', `/notifications/${id}/read`, {});
      await loadData();
    } catch {
      // ignore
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
        <Text style={styles.title}>Activity &amp; Alerts</Text>

        <View style={styles.tabRow}>
          <Pressable
            onPress={() => setTab('logs')}
            style={[styles.tabBtn, tab === 'logs' && styles.tabActive]}
          >
            <Text style={[styles.tabText, tab === 'logs' && styles.tabTextActive]}>
              Entry / Exit ({logs.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setTab('alerts')}
            style={[styles.tabBtn, tab === 'alerts' && styles.tabActive]}
          >
            <Text style={[styles.tabText, tab === 'alerts' && styles.tabTextActive]}>
              Notifications ({notifications.filter((n) => !n.is_read).length})
            </Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {loading ? (
          <ActivityIndicator color={COLORS.yellow} style={{ marginTop: 40 }} />
        ) : tab === 'logs' ? (
          logs.length === 0 ? (
            <Text style={styles.empty}>No entry/exit records yet.</Text>
          ) : (
            logs.map((log) => (
              <View key={log.log_id} style={styles.card}>
                <View style={styles.row}>
                  <Text style={styles.cardTitle}>
                    {log.gate_name || 'Main Gate'}
                  </Text>
                  <Text
                    style={{
                      color:
                        log.status === 'checked_in' ? COLORS.green : COLORS.muted,
                      fontSize: 11,
                      fontWeight: '800',
                    }}
                  >
                    {(log.status || '').toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.meta}>
                  Entry:{' '}
                  {log.entry_time
                    ? new Date(log.entry_time).toLocaleString()
                    : '—'}
                </Text>
                {log.exit_time ? (
                  <Text style={styles.meta}>
                    Exit: {new Date(log.exit_time).toLocaleString()}
                  </Text>
                ) : null}
              </View>
            ))
          )
        ) : notifications.length === 0 ? (
          <Text style={styles.empty}>No notifications yet.</Text>
        ) : (
          notifications.map((item) => (
            <Pressable
              key={item.notification_id}
              onPress={() => !item.is_read && markRead(item.notification_id)}
              style={[
                styles.card,
                !item.is_read && { borderColor: COLORS.yellow },
              ]}
            >
              <View style={styles.row}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                {!item.is_read ? (
                  <Text style={styles.newBadge}>NEW</Text>
                ) : null}
              </View>
              <Text style={styles.body}>{item.message}</Text>
              <Text style={styles.meta}>
                {new Date(item.created_at).toLocaleString()}
              </Text>
            </Pressable>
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
  cardTitle: { color: COLORS.text, fontSize: 14.5, fontWeight: '800' },
  body: { color: COLORS.text, fontSize: 12.5, marginTop: 6, lineHeight: 18 },
  meta: { color: COLORS.muted, fontSize: 11.5, marginTop: 4 },
  newBadge: { color: COLORS.green, fontSize: 10.5, fontWeight: '800' },
  empty: { color: COLORS.muted, textAlign: 'center', marginTop: 40 },
  errorText: { color: COLORS.red, marginBottom: 12 },
});
