import React, { useState } from 'react';
import { router, type Href, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Boton } from '@/components/Boton';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { IndicadorCarga, MensajeError } from '@/components/Indicadores';
import { Semaforo } from '@/components/Semaforo';
import { Tarjeta } from '@/components/Tarjeta';
import { useColors } from '@/hooks/useColors';
import { obtenerMensajeError } from '@/services/api';
import {
  getListarDonacionesQueryKey,
  getListarLotesCercanosQueryKey,
  getObtenerResumenReceptorQueryKey,
  useListarLotesCercanos,
  useSolicitarDonacion,
} from '@workspace/api-client-react';

function esConflicto(error: unknown) {
  return Boolean(error && typeof error === 'object' && 'status' in error && error.status === 409);
}

export default function ConfirmarSolicitud() {
  const colores = useColors();
  const cliente = useQueryClient();
  const { id, radio_km } = useLocalSearchParams<{ id: string; radio_km?: string }>();
  const radio = [5, 10, 20].includes(Number(radio_km)) ? Number(radio_km) : 10;
  const parametros = { radio_km: radio };
  const lotesQuery = useListarLotesCercanos(parametros, {
    query: { enabled: Boolean(id), queryKey: getListarLotesCercanosQueryKey(parametros) },
  });
  const solicitar = useSolicitarDonacion();
  const [error, setError] = useState('');
  const lote = lotesQuery.data?.datos.find((item) => item.id === id);

  const confirmar = () => {
    if (!lote) return;
    setError('');
    solicitar.mutate(
      { data: { lote_id: lote.id } },
      {
        onSuccess: async () => {
          await Promise.all([
            cliente.invalidateQueries({ queryKey: getListarDonacionesQueryKey() }),
            cliente.invalidateQueries({ queryKey: getListarLotesCercanosQueryKey() }),
            cliente.invalidateQueries({ queryKey: getObtenerResumenReceptorQueryKey() }),
          ]);
          router.replace({
            pathname: '/(tabs)/donaciones',
            params: { vista: 'proceso' },
          } as Href);
        },
        onError: (errorSolicitud) => {
          if (esConflicto(errorSolicitud)) {
            void Promise.all([
              cliente.invalidateQueries({ queryKey: getListarLotesCercanosQueryKey() }),
              cliente.invalidateQueries({ queryKey: getObtenerResumenReceptorQueryKey() }),
            ]).finally(() => {
              router.replace({
                pathname: '/(tabs)/seccion2',
                params: { radio_km: String(radio), conflicto: 'no-disponible' },
              } as Href);
            });
          } else {
            setError(obtenerMensajeError(errorSolicitud, 'No se pudo solicitar la donación.'));
          }
        },
      },
    );
  };

  const fecha = lote
    ? new Date(`${lote.fecha_caducidad.slice(0, 10)}T12:00:00`).toLocaleDateString('es-MX', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';

  return (
    <ContenedorPantalla>
      <ScrollView contentContainerStyle={styles.contenido} showsVerticalScrollIndicator={false}>
        <View style={styles.encabezado}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            onPress={() => router.back()}
            style={[styles.volver, { backgroundColor: colores.card, borderColor: colores.border }]}
          >
            <Feather name="arrow-left" size={20} color={colores.foreground} />
          </Pressable>
          <Text style={[styles.titulo, { color: colores.foreground }]}>Confirmar solicitud</Text>
        </View>
        <Text style={[styles.subtitulo, { color: colores.mutedForeground }]}>
          Revisa la donación antes de solicitarla.
        </Text>

        {lotesQuery.isLoading ? (
          <IndicadorCarga texto="Cargando donación…" />
        ) : lotesQuery.isError ? (
          <MensajeError texto="No pudimos cargar esta donación." alReintentar={() => void lotesQuery.refetch()} />
        ) : lote ? (
          <>
            <Tarjeta style={styles.resumen}>
              <View style={[styles.icono, { backgroundColor: colores.secondary }]}>
                <Feather name="package" size={22} color={colores.primary} />
              </View>
              <Text style={[styles.producto, { color: colores.foreground }]}>{lote.producto}</Text>
              <Text style={[styles.cantidad, { color: colores.mutedForeground }]}>
                {lote.cantidad} {lote.unidad_medida}
              </Text>
              <View style={[styles.divisor, { backgroundColor: colores.border }]} />
              <Dato etiqueta="Donador" valor={lote.donador_nombre} />
              <Dato etiqueta="Distancia" valor={`${lote.distancia_km.toFixed(1)} km`} />
              <Dato etiqueta="Caduca" valor={fecha} />
              <Semaforo
                estado={lote.semaforo === 'normal' ? 'verde' : lote.semaforo === 'proximo' ? 'amarillo' : 'rojo'}
                texto={lote.semaforo === 'normal' ? 'En buen estado' : lote.semaforo === 'proximo' ? 'Próximo a vencer' : 'Crítico'}
              />
            </Tarjeta>
            {error ? <MensajeError texto={error} alReintentar={confirmar} /> : null}
            <Boton
              titulo="Confirmar"
              icono="check"
              onPress={confirmar}
              cargando={solicitar.isPending}
              testID="confirmar-solicitud"
            />
            <Boton
              titulo="Volver"
              variante="secundario"
              onPress={() => router.back()}
              deshabilitado={solicitar.isPending}
              testID="volver-solicitud"
            />
          </>
        ) : (
          <Tarjeta style={styles.vacio}>
            <Feather name="alert-circle" size={24} color={colores.signalYellow} />
            <Text style={[styles.textoVacio, { color: colores.mutedForeground }]}>
              Esta donación ya no aparece en la lista. Vuelve a consultar los lotes cercanos.
            </Text>
            <Boton
              titulo="Volver a Cerca de mí"
              icono="map-pin"
              onPress={() => router.replace('/(tabs)/seccion2' as Href)}
            />
          </Tarjeta>
        )}
      </ScrollView>
    </ContenedorPantalla>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  const colores = useColors();
  return (
    <View style={styles.dato}>
      <Text style={[styles.etiqueta, { color: colores.mutedForeground }]}>{etiqueta}</Text>
      <Text style={[styles.valor, { color: colores.foreground }]}>{valor}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 22, paddingBottom: 44, gap: 15 },
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  volver: { width: 43, height: 43, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontSize: 21, fontFamily: 'Inter_700Bold' },
  subtitulo: { fontSize: 14, lineHeight: 21, fontFamily: 'Inter_400Regular' },
  resumen: { alignItems: 'center', gap: 11, padding: 20 },
  icono: { width: 55, height: 55, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  producto: { fontSize: 22, textAlign: 'center', fontFamily: 'Inter_700Bold' },
  cantidad: { fontSize: 15, fontFamily: 'Inter_500Medium' },
  divisor: { height: 1, alignSelf: 'stretch', marginVertical: 2 },
  dato: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  etiqueta: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  valor: { flex: 1, textAlign: 'right', fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  vacio: { alignItems: 'center', gap: 14, padding: 22 },
  textoVacio: { fontSize: 14, lineHeight: 21, textAlign: 'center', fontFamily: 'Inter_400Regular' },
});
