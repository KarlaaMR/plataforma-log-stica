import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';

type EstadoSemaforo = 'rojo' | 'amarillo' | 'verde';

export function Semaforo({
  estado = 'verde',
  texto,
}: {
  estado?: EstadoSemaforo;
  texto: string;
}) {
  const colores = useColors();
  const luces = [
    { nombre: 'rojo', color: colores.signalRed },
    { nombre: 'amarillo', color: colores.signalYellow },
    { nombre: 'verde', color: colores.signalGreen },
  ] as const;
  return (
    <View
      accessibilityLabel={`Estado ${estado}: ${texto}`}
      style={[
        styles.contenedor,
        { backgroundColor: colores.card, borderColor: colores.border },
      ]}
    >
      <View style={styles.luces}>
        {luces.map((luz) => (
          <View
            key={luz.nombre}
            style={[
              styles.luz,
              {
                backgroundColor:
                  luz.nombre === estado ? luz.color : `${luz.color}35`,
                borderColor: luz.color,
              },
            ]}
          />
        ))}
      </View>
      <Text style={[styles.texto, { color: colores.foreground }]}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 999,
  },
  luces: { flexDirection: 'row', gap: 4 },
  luz: { width: 11, height: 11, borderRadius: 6, borderWidth: 1 },
  texto: { fontSize: 13, fontWeight: '600', fontFamily: 'Inter_600SemiBold' },
});
