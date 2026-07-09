import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Tabs } from 'expo-router';

import { useTheme } from '@/hooks/use-theme';

export default function TabsLayout() {
  const theme = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.text,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: { backgroundColor: theme.background },
      }}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Home', tabBarIcon: ({ color }) => <FontAwesome size={24} name="home" color={color} /> }}
      />
      <Tabs.Screen
        name="wardrobe"
        options={{ title: 'Wardrobe', tabBarIcon: ({ color }) => <FontAwesome size={24} name="th-large" color={color} /> }}
      />
      <Tabs.Screen
        name="tryon"
        options={{ title: 'Try-On', tabBarIcon: ({ color }) => <FontAwesome size={22} name="magic" color={color} /> }}
      />
      <Tabs.Screen
        name="history"
        options={{ title: 'History', tabBarIcon: ({ color }) => <FontAwesome size={22} name="history" color={color} /> }}
      />
      <Tabs.Screen
        name="account"
        options={{ title: 'Account', tabBarIcon: ({ color }) => <FontAwesome size={22} name="user" color={color} /> }}
      />
    </Tabs>
  );
}
