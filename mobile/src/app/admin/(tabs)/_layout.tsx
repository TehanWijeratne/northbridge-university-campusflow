import { Tabs } from 'expo-router';
import { useTabLayout } from '@/components/AppTabs';
import { tabIcon } from '@/components/TabBar';

export default function AdminTabs() {
  const layout = useTabLayout();
  return (
    <Tabs {...layout}>
      <Tabs.Screen name="index" options={{ title: 'Dashboard', tabBarIcon: tabIcon('speedometer-outline', 'speedometer') }} />
      <Tabs.Screen name="facilities" options={{ title: 'Facilities', tabBarIcon: tabIcon('business-outline', 'business') }} />
      <Tabs.Screen name="bookings" options={{ title: 'Bookings', tabBarIcon: tabIcon('calendar-outline', 'calendar') }} />
      <Tabs.Screen name="manage" options={{ title: 'Manage', tabBarIcon: tabIcon('grid-outline', 'grid') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('person-outline', 'person') }} />
    </Tabs>
  );
}
