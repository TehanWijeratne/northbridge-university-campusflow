import { Tabs } from 'expo-router';
import { useTabLayout } from '@/components/AppTabs';
import { tabIcon } from '@/components/TabBar';

export default function StudentTabs() {
  const layout = useTabLayout();
  return (
    <Tabs {...layout}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home-outline', 'home') }} />
      <Tabs.Screen name="facilities" options={{ title: 'Facilities', tabBarIcon: tabIcon('business-outline', 'business') }} />
      <Tabs.Screen name="bookings" options={{ title: 'Bookings', tabBarIcon: tabIcon('calendar-outline', 'calendar') }} />
      <Tabs.Screen name="services" options={{ title: 'Services', tabBarIcon: tabIcon('grid-outline', 'grid') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('person-outline', 'person') }} />
    </Tabs>
  );
}
