import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { useSesion } from '@/context/SessionContext';

export default function NavegacionAutenticacion() {
  const { sesion, cargando } = useSesion();
  if (!cargando && sesion) return <Redirect href="/(tabs)" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
    </Stack>
  );
}
