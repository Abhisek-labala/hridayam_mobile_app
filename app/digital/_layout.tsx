import { Stack } from 'expo-router';
import React from 'react';

import { AppNavbar } from '@/src/components/AppNavbar';

export default function DigitalStackLayout() {
  return (
    <Stack
      screenOptions={{
        header: () => <AppNavbar showBack />,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="patient-detail" options={{ title: 'Patient Details' }} />
      <Stack.Screen name="followup" options={{ title: 'Day 3–180 Follow-up' }} />
    </Stack>
  );
}
