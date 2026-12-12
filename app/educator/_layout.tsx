import { Stack } from 'expo-router';
import React from 'react';

import { AppNavbar } from '@/src/components/AppNavbar';

export default function EducatorStackLayout() {
  return (
    <Stack
      screenOptions={{
        header: () => <AppNavbar showBack />,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="inquiry" options={{ title: 'Patient Information' }} />
      <Stack.Screen name="upload-documents" options={{ title: 'Upload Documents' }} />
      <Stack.Screen name="patient-detail" options={{ title: 'Patient Details' }} />
      <Stack.Screen name="followups" options={{ title: 'Patient Follow-ups' }} />
    </Stack>
  );
}
