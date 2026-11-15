import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import type { LoteCercano } from '@workspace/api-client-react';

interface Props {
  latitudReceptor: number;
  longitudReceptor: number;
  radioKm: number;
  lotes: LoteCercano[];
  seleccionado: string | null;
  colorReceptor: string;
  colorSemaforo: (semaforo: LoteCercano['semaforo']) => string;
  alSeleccionar: (id: string) => void;
}

export function MapaCercano(_props: Props) {
  const colores = useColors();
  return (
    <View
      accessibilityLabel="La vista de mapa interactiva está disponible en Expo Go"
      style={[styles.mapa, { backgroundColor: colores.secondary, borderColor: colores.border }]}
      testID="mapa-lotes-cercanos"
    >
      <Feather name="map" size={27} color={colores.primary} />
      <Text style={[styles.titulo, { color: colores.foreground }]}>Vista de mapa</Text>
      <Text style={[styles.nota, { color: colores.mutedForeground }]}>
        Abre la app en Expo Go para ver los pines. En este navegador puedes consultar los lotes en Lista.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mapa: { minHeight: 280, padding: 24, borderWidth: 1, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 10 },
  titulo: { fontSize: 17, fontFamily: 'Inter_700Bold' },
  nota: { textAlign: 'center', fontSize: 13, lineHeight: 19, fontFamily: 'Inter_400Regular' },
});
