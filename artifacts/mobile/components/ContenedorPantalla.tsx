import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';

export function ContenedorPantalla({
  children,
}: {
  children: React.ReactNode;
}) {
  const colores = useColors();
  return (
    <SafeAreaView
      edges={['top']}
      style={[
        styles.contenedor,
        { backgroundColor: colores.background },
        Platform.OS === 'web' && styles.webInsets,
      ]}
    >
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1 },
  webInsets: { paddingTop: 67, paddingBottom: 34 },
});
