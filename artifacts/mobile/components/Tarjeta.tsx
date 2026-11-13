import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { useColors } from '@/hooks/useColors';

interface Props {
  children: ReactNode;
  seleccionada?: boolean;
  alPresionar?: () => void;
  testID?: string;
  style?: StyleProp<ViewStyle>;
  etiquetaAccesible?: string;
}

export function Tarjeta({
  children,
  seleccionada = false,
  alPresionar,
  testID,
  style,
  etiquetaAccesible,
}: Props) {
  const colores = useColors();
  const estilos = [
    styles.tarjeta,
    {
      backgroundColor: colores.card,
      borderColor: seleccionada ? colores.primary : colores.border,
      borderWidth: seleccionada ? 2 : 1,
    },
    style,
  ];

  if (alPresionar) {
    return (
      <Pressable
        accessibilityLabel={etiquetaAccesible}
        accessibilityRole="button"
        accessibilityState={{ selected: seleccionada }}
        onPress={alPresionar}
        style={({ pressed }) => [
          estilos,
          pressed && { opacity: 0.86, transform: [{ scale: 0.99 }] },
        ]}
        testID={testID}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View accessibilityLabel={etiquetaAccesible} style={estilos} testID={testID}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
  },
});
