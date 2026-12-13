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

export default function MemberHomeScreen({ navigation }) {
  const { session, logout, authRequest } = useAuth();
  const profile = session?.profile || {};
  const isResident = session?.role === 'resident';

  const [unreadCount, setUnreadCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const loadUnread = useCallback(async () => {
    try {
      const res = await authRequest('get', '/notifications/me/unread-count');
      setUnreadCount(res.data?.unread_count || 0);
    } catch {
      // ignore silent refresh failure
    }
  }, [authRequest]);

  useEffect(() => {
    loadUnread();
  }, [loadUnread]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadUnread();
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
            <Text style={styles.eyebrow}>
              {isResident ? 'RESIDENT PORTAL' : 'EMPLOYEE WORKSPACE'}
            </Text>
            <Text style={styles.heading}>
              Hi, {profile.full_name?.split(' ')[0] || 'Member'}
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
            {isResident
              ? `Flat ${profile.flat_number}${profile.block ? ` · Block ${profile.block}` : ''}`
              : `${profile.department || 'Office Member'}${profile.designation ? ` · ${profile.designation}` : ''}`}
          </Text>

          <View style={styles.chipRow}>
            <View style={styles.activeChip}>
              <Text style={styles.activeChipText}>Active Account</Text>
            </View>
            <View style={styles.codeChip}>
              <Text style={styles.codeChipText}>
                {isResident ? profile.resident_code : profile.employee_code}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.grid}>
          <Pressable
            onPress={() => navigation.navigate('QR Pass')}
            style={styles.actionCard}
          >
            <Ionicons name="qr-code-outline" size={24} color={COLORS.yellow} />
            <Text style={styles.actionTitle}>Digital QR Pass</Text>
            <Text style={styles.actionDesc}>
              Generate &amp; show your gate pass
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('Visitors')}
            style={styles.actionCard}
          >
            <Ionicons name="people-outline" size={24} color={COLORS.yellow} />
            <Text style={styles.actionTitle}>Visitors</Text>
            <Text style={styles.actionDesc}>
              Pre-register &amp; approve guests
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('History')}
            style={styles.actionCard}
          >
            <Ionicons name="time-outline" size={24} color={COLORS.yellow} />
            <Text style={styles.actionTitle}>Entry / Exit</Text>
            <Text style={styles.actionDesc}>
              Gate logs &amp; {unreadCount} unread alert(s)
            </Text>
          </Pressable>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.sectionTitle}>Profile Details</Text>
          {[
            ['Full Name', profile.full_name],
            ['Email', profile.email],
            ['Phone', profile.phone || 'Not provided'],
            isResident
              ? ['Flat Role', profile.is_primary ? 'Primary Resident' : 'Additional Resident']
              : ['Department', profile.department || 'Not provided'],
          ].map(([label, value]) => (
            <View key={label} style={styles.infoRow}>
              <Text style={styles.infoLabel}>{label}</Text>
              <Text style={styles.infoValue}>{value}</Text>
            </View>
          ))}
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
  heading: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: 'rgba(248,113,113,0.1)',
  },
  logoutText: {
    color: COLORS.red,
    fontSize: 12.5,
    fontWeight: '700',
  },
  banner: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    marginBottom: 16,
  },
  orgName: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
  },
  orgMeta: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 4,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  activeChip: {
    backgroundColor: 'rgba(34,197,94,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  activeChipText: {
    color: COLORS.green,
    fontSize: 11.5,
    fontWeight: '700',
  },
  codeChip: {
    backgroundColor: 'rgba(255,226,89,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  codeChipText: {
    color: COLORS.yellow,
    fontSize: 11.5,
    fontWeight: '700',
  },
  grid: {
    gap: 12,
    marginBottom: 16,
  },
  actionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  actionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 8,
  },
  actionDesc: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 2,
  },
  infoCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  infoLabel: { color: COLORS.muted, fontSize: 12.5 },
  infoValue: { color: COLORS.text, fontSize: 12.5, fontWeight: '600' },
});
