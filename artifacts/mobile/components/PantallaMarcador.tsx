import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { Tarjeta } from '@/components/Tarjeta';
import { useColors } from '@/hooks/useColors';

export function PantallaMarcador({
  titulo,
  fase,
  detalle,
  icono,
}: {
  titulo: string;
  fase: 'Fase 5' | 'Fase 6';
  detalle: string;
  icono: React.ComponentProps<typeof Feather>['name'];
}) {
  const colores = useColors();
  return (
    <ContenedorPantalla>
      <View style={styles.contenido}>
        <Text style={[styles.fase, { color: colores.primary }]}>{fase}</Text>
        <Text style={[styles.titulo, { color: colores.foreground }]}>
          {titulo}
        </Text>
        <Tarjeta style={styles.tarjeta}>
          <View style={styles.ilustracion}>
            <View style={[styles.icono, { backgroundColor: colores.secondary }]}>
              <Feather name={icono} size={30} color={colores.primary} />
            </View>
            <Text style={[styles.texto, { color: colores.foreground }]}>
              {detalle}
            </Text>
            <Text style={[styles.ayuda, { color: colores.mutedForeground }]}>
              Esta sección se habilitará en {fase}.
            </Text>
          </View>
        </Tarjeta>
      </View>
    </ContenedorPantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { flex: 1, padding: 24, gap: 10 },
  fase: { fontSize: 13, fontFamily: 'Inter_700Bold', letterSpacing: 0.5 },
  titulo: { fontSize: 30, fontFamily: 'Inter_700Bold' },
  tarjeta: { marginTop: 18, minHeight: 230, justifyContent: 'center' },
  ilustracion: { alignItems: 'center', gap: 13, padding: 8 },
  icono: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texto: { textAlign: 'center', fontSize: 17, fontFamily: 'Inter_600SemiBold' },
  ayuda: { textAlign: 'center', fontSize: 14, lineHeight: 20, fontFamily: 'Inter_400Regular' },
});
