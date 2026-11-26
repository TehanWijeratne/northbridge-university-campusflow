import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Constrained, MAX_WIDTH, useResponsive } from '@/lib/layout';
import { SideNav } from './SideNav';
import { tabScreenOptions } from './TabBar';

type TabsProps = ComponentProps<typeof Tabs>;

/**
 * Props for the role tab navigators: bottom tab bar on phones,
 * left sidebar + width-limited content on tablets and desktop browsers.
 */
export function useTabLayout(): Pick<TabsProps, 'screenOptions' | 'tabBar' | 'screenLayout'> {
  const { wide } = useResponsive();
  if (!wide) return { screenOptions: tabScreenOptions };
  return {
    screenOptions: { ...tabScreenOptions, tabBarPosition: 'left', tabBarStyle: undefined },
    tabBar: (props) => <SideNav {...props} />,
    screenLayout: ({ children }) => <Constrained maxWidth={MAX_WIDTH.page}>{children}</Constrained>,
  };
}
