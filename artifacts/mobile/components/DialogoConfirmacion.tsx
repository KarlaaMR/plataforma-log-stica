import React from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';

interface Props {
  visible: boolean;
  titulo: string;
  mensaje: string;
  textoConfirmar: string;
  peligro?: boolean;
  cargando?: boolean;
  onCancelar: () => void;
  onConfirmar: () => void;
}

export function DialogoConfirmacion({
  visible,
  titulo,
  mensaje,
  textoConfirmar,
  peligro = false,
  cargando = false,
  onCancelar,
  onConfirmar,
}: Props) {
  const colores = useColors();

  return (
    <Modal
      animationType="fade"
      onRequestClose={onCancelar}
      transparent
      visible={visible}
    >
      <View style={styles.overlay} accessibilityViewIsModal>
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.fondo]}
        >
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: colores.foreground, opacity: 0.42 },
            ]}
          />
        </View>
        <View style={[styles.dialogo, { backgroundColor: colores.card, borderColor: colores.border }]}>
          <Text style={[styles.titulo, { color: colores.foreground }]}>{titulo}</Text>
          <Text style={[styles.mensaje, { color: colores.mutedForeground }]}>{mensaje}</Text>
          <View style={styles.acciones}>
            <Pressable
              accessibilityRole="button"
              disabled={cargando}
              onPress={onCancelar}
              style={[styles.boton, { backgroundColor: colores.secondary }]}
              testID="cancelar-dialogo"
            >
              <Text style={[styles.textoBoton, { color: colores.secondaryForeground }]}>Volver</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: cargando }}
              disabled={cargando}
              onPress={onConfirmar}
              style={[
                styles.boton,
                { backgroundColor: peligro ? colores.destructive : colores.primary },
              ]}
              testID="confirmar-dialogo"
            >
              {cargando ? (
                <ActivityIndicator color={colores.primaryForeground} />
              ) : (
                <Text style={[styles.textoBoton, { color: colores.primaryForeground }]}>
                  {textoConfirmar}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: 24 },
  fondo: { flex: 1 },
  dialogo: { borderWidth: 1, borderRadius: 22, padding: 22, gap: 12 },
  titulo: { fontSize: 19, fontFamily: 'Inter_700Bold' },
  mensaje: { fontSize: 14, lineHeight: 21, fontFamily: 'Inter_400Regular' },
  acciones: { flexDirection: 'row', gap: 10, marginTop: 6 },
  boton: { flex: 1, minHeight: 49, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  textoBoton: { fontSize: 14, fontFamily: 'Inter_700Bold' },
});
