import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { useColors } from '@/hooks/useColors';

type Variante = 'principal' | 'secundario' | 'texto' | 'peligro';

interface Props {
  titulo: string;
  onPress: () => void;
  variante?: Variante;
  cargando?: boolean;
  deshabilitado?: boolean;
  icono?: ComponentProps<typeof Feather>['name'];
  testID?: string;
}

export function Boton({
  titulo,
  onPress,
  variante = 'principal',
  cargando = false,
  deshabilitado = false,
  icono,
  testID,
}: Props) {
  const colores = useColors();
  const inactivo = deshabilitado || cargando;
  const fondo =
    variante === 'principal'
      ? colores.primary
      : variante === 'peligro'
        ? colores.destructive
        : variante === 'secundario'
          ? colores.secondary
          : 'transparent';
  const colorTexto =
    variante === 'principal' || variante === 'peligro'
      ? colores.primaryForeground
      : variante === 'texto'
        ? colores.primary
        : colores.secondaryForeground;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactivo }}
      disabled={inactivo}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.boton,
        {
          backgroundColor: fondo,
          borderColor: variante === 'secundario' ? colores.border : 'transparent',
          borderWidth: variante === 'secundario' ? 1 : 0,
          opacity: inactivo ? 0.58 : pressed ? 0.84 : 1,
          transform: [{ scale: pressed && !inactivo ? 0.985 : 1 }],
        },
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={colorTexto} />
      ) : (
        <View style={styles.contenido}>
          {icono ? <Feather name={icono} size={18} color={colorTexto} /> : null}
          <Text style={[styles.texto, { color: colorTexto }]}>{titulo}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    minHeight: 56,
    paddingHorizontal: 20,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contenido: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  texto: { fontSize: 16, fontWeight: '700', fontFamily: 'Inter_700Bold' },
});
