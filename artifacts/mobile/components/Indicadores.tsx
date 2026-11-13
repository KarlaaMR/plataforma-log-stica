import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';

export function IndicadorCarga({ texto = 'Cargando…' }: { texto?: string }) {
  const colores = useColors();
  return (
    <View accessibilityRole="progressbar" style={styles.carga}>
      <ActivityIndicator color={colores.primary} size="large" />
      <Text style={[styles.textoCarga, { color: colores.mutedForeground }]}>
        {texto}
      </Text>
    </View>
  );
}

export function MensajeError({
  texto,
  alReintentar,
}: {
  texto: string;
  alReintentar?: () => void;
}) {
  const colores = useColors();
  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.error,
        {
          backgroundColor: colores.destructiveSoft,
          borderColor: colores.destructive,
        },
      ]}
    >
      <Feather name="alert-circle" size={20} color={colores.destructive} />
      <View style={styles.cuerpoError}>
        <Text style={[styles.textoError, { color: colores.foreground }]}>
          {texto}
        </Text>
        {alReintentar ? (
          <Pressable
            accessibilityRole="button"
            onPress={alReintentar}
            testID="reintentar"
          >
            <Text style={[styles.reintentar, { color: colores.primary }]}>
              Intentar de nuevo
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  carga: {
    flex: 1,
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  textoCarga: { fontSize: 15, fontFamily: 'Inter_500Medium' },
  error: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
  },
  cuerpoError: { flex: 1, gap: 7 },
  textoError: { fontSize: 14, lineHeight: 20, fontFamily: 'Inter_500Medium' },
  reintentar: { fontSize: 14, fontFamily: 'Inter_700Bold' },
});
