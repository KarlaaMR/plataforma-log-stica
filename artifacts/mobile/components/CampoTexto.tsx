import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { KeyboardTypeOptions, TextInputProps } from 'react-native';
import { useColors } from '@/hooks/useColors';

interface Props {
  etiqueta: string;
  valor: string;
  alCambiar: (texto: string) => void;
  marcador?: string;
  error?: string;
  seguro?: boolean;
  teclado?: KeyboardTypeOptions;
  capitalizacion?: TextInputProps['autoCapitalize'];
  autocompletar?: TextInputProps['autoComplete'];
  testID?: string;
}

export function CampoTexto({
  etiqueta,
  valor,
  alCambiar,
  marcador,
  error,
  seguro = false,
  teclado = 'default',
  capitalizacion = 'sentences',
  autocompletar,
  testID,
}: Props) {
  const colores = useColors();
  return (
    <View style={styles.grupo}>
      <Text style={[styles.etiqueta, { color: colores.foreground }]}>
        {etiqueta}
      </Text>
      <TextInput
        accessibilityLabel={etiqueta}
        autoCapitalize={capitalizacion}
        autoComplete={autocompletar}
        keyboardType={teclado}
        onChangeText={alCambiar}
        placeholder={marcador}
        placeholderTextColor={colores.mutedForeground}
        secureTextEntry={seguro}
        style={[
          styles.campo,
          {
            backgroundColor: colores.card,
            borderColor: error ? colores.destructive : colores.input,
            color: colores.foreground,
          },
        ]}
        testID={testID}
        value={valor}
      />
      {error ? (
        <Text accessibilityRole="alert" style={[styles.error, { color: colores.destructive }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 7 },
  etiqueta: { fontSize: 14, fontWeight: '600', fontFamily: 'Inter_600SemiBold' },
  campo: {
    minHeight: 54,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 15,
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
  },
  error: { fontSize: 13, fontFamily: 'Inter_500Medium' },
});
