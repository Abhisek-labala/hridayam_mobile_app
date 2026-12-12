import { Stack } from 'expo-router';
import React from 'react';

import { AppNavbar } from '@/src/components/AppNavbar';

export default function PmMisStackLayout() {
  return (
    <Stack
      screenOptions={{
        header: () => <AppNavbar showBack />,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="patients" options={{ title: 'Feedbacks & Patients' }} />
      <Stack.Screen name="patient-detail" options={{ title: 'Patient Details' }} />
      <Stack.Screen name="followups" options={{ title: 'Patient Follow-ups' }} />
      <Stack.Screen name="assign" options={{ title: 'Assign Hierarchy' }} />
    </Stack>
  );
}
