import { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../theme/colors';

export default function GuardHomeScreen({ navigation }) {
  const { session, logout, authRequest } = useAuth();
  const profile = session?.profile || {};

  const [checkedInCount, setCheckedInCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const loadSummary = useCallback(async () => {
    try {
      const res = await authRequest(
        'get',
        '/security-guard/entry-exit?status_filter=checked_in'
      );
      setCheckedInCount(res.data?.length || 0);
    } catch {
      // ignore
    }
  }, [authRequest]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSummary();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.yellow}
          />
        }
      >
        <View style={styles.topRow}>
          <View>
            <Text style={styles.eyebrow}>SECURITY DESK</Text>
            <Text style={styles.heading}>
              {profile.full_name || 'Security Guard'}
            </Text>
          </View>

          <Pressable onPress={logout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={18} color={COLORS.red} />
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>
        </View>

        <View style={styles.banner}>
          <Text style={styles.orgName}>{profile.organization_name}</Text>
          <Text style={styles.orgMeta}>
            {profile.assigned_gate || 'Main Gate'}
            {profile.shift ? ` · ${profile.shift} Shift` : ''}
          </Text>

          <View style={styles.chipRow}>
            <View style={styles.activeChip}>
              <Text style={styles.activeChipText}>
                {checkedInCount} Checked In Now
              </Text>
            </View>
            <View style={styles.codeChip}>
              <Text style={styles.codeChipText}>{profile.guard_code}</Text>
            </View>
          </View>
        </View>

        <View style={styles.grid}>
          <Pressable
            onPress={() => navigation.navigate('Scan QR')}
            style={styles.actionCard}
          >
            <Ionicons name="scan-outline" size={24} color={COLORS.yellow} />
            <Text style={styles.actionTitle}>Scan &amp; Verify QR</Text>
            <Text style={styles.actionDesc}>
              Verify member or visitor passes and record entry/exit
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('Walk-In')}
            style={styles.actionCard}
          >
            <Ionicons name="person-add-outline" size={24} color={COLORS.yellow} />
            <Text style={styles.actionTitle}>Walk-In Visitors</Text>
            <Text style={styles.actionDesc}>
              Register walk-ins &amp; check host approvals
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('Logs')}
            style={styles.actionCard}
          >
            <Ionicons name="list-outline" size={24} color={COLORS.yellow} />
            <Text style={styles.actionTitle}>Gate Logs</Text>
            <Text style={styles.actionDesc}>
              Monitor live check-ins and process check-outs
            </Text>
          </Pressable>
        </View>
      </ScrollView>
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
  eyebrow: {
    color: COLORS.yellow,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  heading: { color: COLORS.text, fontSize: 24, fontWeight: '800', marginTop: 2 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: 'rgba(248,113,113,0.1)',
  },
  logoutText: { color: COLORS.red, fontSize: 12.5, fontWeight: '700' },
  banner: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    marginBottom: 16,
  },
  orgName: { color: COLORS.text, fontSize: 19, fontWeight: '800' },
  orgMeta: { color: COLORS.muted, fontSize: 13, marginTop: 4 },
  chipRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  activeChip: {
    backgroundColor: 'rgba(34,197,94,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  activeChipText: { color: COLORS.green, fontSize: 11.5, fontWeight: '700' },
  codeChip: {
    backgroundColor: 'rgba(255,226,89,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  codeChipText: { color: COLORS.yellow, fontSize: 11.5, fontWeight: '700' },
  grid: { gap: 12 },
  actionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  actionTitle: { color: COLORS.text, fontSize: 15.5, fontWeight: '700', marginTop: 8 },
  actionDesc: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
});
