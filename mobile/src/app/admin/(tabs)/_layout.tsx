import { Tabs } from 'expo-router';
import { tabIcon, tabScreenOptions } from '@/components/TabBar';

export default function AdminTabs() {
  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen name="index" options={{ title: 'Dashboard', tabBarIcon: tabIcon('speedometer-outline', 'speedometer') }} />
      <Tabs.Screen name="facilities" options={{ title: 'Facilities', tabBarIcon: tabIcon('business-outline', 'business') }} />
      <Tabs.Screen name="bookings" options={{ title: 'Bookings', tabBarIcon: tabIcon('calendar-outline', 'calendar') }} />
      <Tabs.Screen name="manage" options={{ title: 'Manage', tabBarIcon: tabIcon('grid-outline', 'grid') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('person-outline', 'person') }} />
    </Tabs>
  );
}
