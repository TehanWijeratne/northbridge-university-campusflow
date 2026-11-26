import { Tabs } from 'expo-router';
import { tabIcon, tabScreenOptions } from '@/components/TabBar';

export default function StudentTabs() {
  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home-outline', 'home') }} />
      <Tabs.Screen name="facilities" options={{ title: 'Facilities', tabBarIcon: tabIcon('business-outline', 'business') }} />
      <Tabs.Screen name="bookings" options={{ title: 'Bookings', tabBarIcon: tabIcon('calendar-outline', 'calendar') }} />
      <Tabs.Screen name="services" options={{ title: 'Services', tabBarIcon: tabIcon('grid-outline', 'grid') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('person-outline', 'person') }} />
    </Tabs>
  );
}
