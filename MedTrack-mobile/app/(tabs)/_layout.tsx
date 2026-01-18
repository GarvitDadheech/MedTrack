import { Tabs } from 'expo-router';
import { Platform, Text } from 'react-native';
import { Colors, Typography } from '@/constants/theme';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textLight,
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopWidth: 1,
          borderTopColor: Colors.border,
          height: Platform.OS === 'ios' ? 88 : 64,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontFamily: Typography.fontFamily.medium,
          fontSize: Typography.fontSize.xs,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Medicines',
          tabBarIcon: ({ color, size }) => (
            <TabBarIcon name="pill" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          tabBarIcon: ({ color, size }) => (
            <TabBarIcon name="calendar" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="missed"
        options={{
          title: 'Missed',
          tabBarIcon: ({ color, size }) => (
            <TabBarIcon name="warning" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}

function TabBarIcon({
  name,
  color,
  size,
}: {
  name: 'pill' | 'calendar' | 'warning';
  color: string;
  size: number;
}) {
  const iconMap = {
    pill: '💊',
    calendar: '📅',
    warning: '⚠️',
  };

  return (
    <Text style={{ fontSize: size }}>
      {iconMap[name]}
    </Text>
  );
}
