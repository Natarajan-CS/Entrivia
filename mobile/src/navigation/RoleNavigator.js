import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';

import MemberHomeScreen from '../screens/member/MemberHomeScreen';
import MemberQrPassScreen from '../screens/member/MemberQrPassScreen';
import MemberVisitorsScreen from '../screens/member/MemberVisitorsScreen';
import MemberHistoryScreen from '../screens/member/MemberHistoryScreen';

import GuardHomeScreen from '../screens/guard/GuardHomeScreen';
import GuardScanScreen from '../screens/guard/GuardScanScreen';
import GuardWalkInScreen from '../screens/guard/GuardWalkInScreen';
import GuardLogsScreen from '../screens/guard/GuardLogsScreen';

const Tab = createBottomTabNavigator();

export default function RoleNavigator() {
  const { session } = useAuth();
  const isGuard = session?.role === 'security_guard';

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.card,
          borderTopColor: COLORS.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: COLORS.yellow,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarIcon: ({ color, size }) => {
          const iconMap = {
            Home: 'home-outline',
            'QR Pass': 'qr-code-outline',
            Visitors: 'people-outline',
            History: 'time-outline',
            Desk: 'shield-checkmark-outline',
            'Scan QR': 'scan-outline',
            'Walk-In': 'person-add-outline',
            Logs: 'list-outline',
          };
          return (
            <Ionicons
              name={iconMap[route.name] || 'ellipse-outline'}
              size={size}
              color={color}
            />
          );
        },
      })}
    >
      {isGuard ? (
        <>
          <Tab.Screen name="Desk" component={GuardHomeScreen} />
          <Tab.Screen name="Scan QR" component={GuardScanScreen} />
          <Tab.Screen name="Walk-In" component={GuardWalkInScreen} />
          <Tab.Screen name="Logs" component={GuardLogsScreen} />
        </>
      ) : (
        <>
          <Tab.Screen name="Home" component={MemberHomeScreen} />
          <Tab.Screen name="QR Pass" component={MemberQrPassScreen} />
          <Tab.Screen name="Visitors" component={MemberVisitorsScreen} />
          <Tab.Screen name="History" component={MemberHistoryScreen} />
        </>
      )}
    </Tab.Navigator>
  );
}
