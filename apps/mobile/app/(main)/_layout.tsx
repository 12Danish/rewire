import React from 'react';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BarChart3, Compass } from 'lucide-react-native';

import { colors, fontFamilies, useResponsiveLayout } from '@/theme';

export default function MainTabsLayout() {
  const insets = useSafeAreaInsets();
  const { isTablet } = useResponsiveLayout();
  const bottomInset = Math.max(insets.bottom, 8);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand.cobalt,
        tabBarInactiveTintColor: colors.text.muted,
        tabBarStyle: {
          backgroundColor: colors.background.surface,
          borderTopColor: colors.border.default,
          borderTopWidth: 1,
          height: (isTablet ? 62 : 56) + bottomInset,
          paddingTop: 6,
          paddingBottom: bottomInset,
          paddingHorizontal: isTablet ? 80 : 0,
        },
        tabBarLabelStyle: {
          fontFamily: fontFamilies.semiBold,
          fontSize: isTablet ? 13 : 12,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Path',
          tabBarIcon: ({ color, size }) => (
            <Compass size={size} color={color} strokeWidth={2.2} />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: 'Stats',
          tabBarIcon: ({ color, size }) => (
            <BarChart3 size={size} color={color} strokeWidth={2.2} />
          ),
        }}
      />
    </Tabs>
  );
}
