import { Stack } from 'expo-router';
import React from 'react';

import { AppNavbar } from '@/src/components/AppNavbar';

export default function RmStackLayout() {
  return (
    <Stack
      screenOptions={{
        header: () => <AppNavbar showBack />,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="patient-detail" options={{ title: 'Patient Details' }} />
    </Stack>
  );
}
