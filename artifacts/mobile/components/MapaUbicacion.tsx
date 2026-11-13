import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';

/** Alternativa para navegador; el mapa nativo se muestra en iOS y Android. */
export function MapaUbicacion({
  latitud,
  longitud,
}: {
  latitud: number;
  longitud: number;
}) {
  const colores = useColors();
  return (
    <View
      accessibilityLabel={`Ubicación: ${latitud.toFixed(5)}, ${longitud.toFixed(5)}`}
      style={[
        styles.mapa,
        { backgroundColor: colores.secondary, borderColor: colores.border },
      ]}
    >
      <Feather name="map-pin" size={26} color={colores.primary} />
      <Text style={[styles.coordenadas, { color: colores.foreground }]}>
        {latitud.toFixed(5)}, {longitud.toFixed(5)}
      </Text>
      <Text style={[styles.nota, { color: colores.mutedForeground }]}>
        Vista del mapa disponible en Expo Go
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mapa: {
    height: 190,
    borderWidth: 1,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  coordenadas: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  nota: { fontSize: 13, fontFamily: 'Inter_400Regular' },
});
