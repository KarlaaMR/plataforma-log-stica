import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { IndicadorCarga } from '@/components/Indicadores';
import { useSesion } from '@/context/SessionContext';

export default function InicioEnrutador() {
  const { sesion, cargando } = useSesion();

  useEffect(() => {
    if (!cargando) {
      router.replace((sesion ? '/(tabs)' : '/(auth)/login') as Href);
    }
  }, [cargando, sesion]);

  return (
    <ContenedorPantalla>
      <View style={styles.contenido}>
        <IndicadorCarga texto="Preparando tu cuenta…" />
      </View>
    </ContenedorPantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { flex: 1, padding: 24 },
});
