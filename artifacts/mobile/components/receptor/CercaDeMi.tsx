import React, { useMemo, useState } from 'react';
import { router, type Href, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { RefreshControl, ScrollView, Pressable, StyleSheet, Text, View } from 'react-native';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { IndicadorCarga, MensajeError } from '@/components/Indicadores';
import { Tarjeta } from '@/components/Tarjeta';
import { useColors } from '@/hooks/useColors';
import { MapaCercano } from './MapaCercano';
import {
  getListarLotesCercanosQueryKey,
  getObtenerPerfilQueryKey,
  useListarLotesCercanos,
  useObtenerPerfil,
} from '@workspace/api-client-react';
import type { LoteCercano } from '@workspace/api-client-react';

type ModoVista = 'lista' | 'mapa';
const RADIOS = [5, 10, 20] as const;

export function CercaDeMi() {
  const colores = useColors();
  const params = useLocalSearchParams<{ radio_km?: string; conflicto?: string }>();
  const radioParam = Number(params.radio_km);
  const [radioLocal, setRadioLocal] = useState<number>(10);
  const radio = RADIOS.includes(radioParam as (typeof RADIOS)[number]) ? radioParam : radioLocal;
  const [modo, setModo] = useState<ModoVista>('lista');
  const [seleccionado, setSeleccionado] = useState<string | null>(null);
  const queryParams = useMemo(() => ({ radio_km: radio }), [radio]);
  const lotesQuery = useListarLotesCercanos(queryParams, {
    query: {
      queryKey: getListarLotesCercanosQueryKey(queryParams),
      staleTime: 15_000,
    },
  });
  const perfilQuery = useObtenerPerfil({
    query: { queryKey: getObtenerPerfilQueryKey(), staleTime: 60_000 },
  });
  const lotes = lotesQuery.data?.datos ?? [];
  const loteSeleccionado = lotes.find((lote) => lote.id === seleccionado);
  const perfil = perfilQuery.data?.datos;
  const latitudReceptor = typeof perfil?.latitud === 'number' ? perfil.latitud : null;
  const longitudReceptor = typeof perfil?.longitud === 'number' ? perfil.longitud : null;
  const colorSemaforo = (semaforo: LoteCercano['semaforo']) =>
    semaforo === 'normal'
      ? colores.signalGreen
      : semaforo === 'proximo'
        ? colores.signalYellow
        : colores.signalRed;

  const cambiarRadio = (nuevoRadio: number) => {
    setRadioLocal(nuevoRadio);
    setSeleccionado(null);
    router.setParams({ radio_km: String(nuevoRadio), conflicto: undefined });
  };
  const actualizar = () => {
    setSeleccionado(null);
    void Promise.all([lotesQuery.refetch(), perfilQuery.refetch()]);
    if (params.conflicto) router.setParams({ conflicto: undefined });
  };
  const abrirDetalle = (id: string) =>
    router.push({
      pathname: '/lotes/[id]',
      params: { id, radio_km: String(radio) },
    } as Href);

  return (
    <ContenedorPantalla>
      <ScrollView
        contentContainerStyle={styles.contenido}
        refreshControl={
          <RefreshControl
            refreshing={lotesQuery.isRefetching || perfilQuery.isRefetching}
            onRefresh={actualizar}
            tintColor={colores.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.encabezado}>
          <Text style={[styles.eyebrow, { color: colores.primary }]}>ALIMENTOS DISPONIBLES</Text>
          <Text style={[styles.titulo, { color: colores.foreground }]}>Cerca de mí</Text>
          <Text style={[styles.subtitulo, { color: colores.mutedForeground }]}>
            Opciones ordenadas por fecha de caducidad y distancia.
          </Text>
        </View>

        {params.conflicto === 'no-disponible' ? (
          <View style={[styles.conflicto, { backgroundColor: colores.destructiveSoft, borderColor: colores.destructive }]}>
            <Feather name="alert-circle" size={19} color={colores.destructive} />
            <Text accessibilityRole="alert" style={[styles.conflictoTexto, { color: colores.foreground }]}>
              Otra organización se adelantó, esta donación ya no está disponible
            </Text>
          </View>
        ) : null}

        <View style={styles.filaRadio}>
          <Text style={[styles.etiqueta, { color: colores.foreground }]}>Radio de búsqueda</Text>
          <View style={styles.radios}>
            {RADIOS.map((opcion) => (
              <Pressable
                key={opcion}
                accessibilityRole="button"
                accessibilityState={{ selected: radio === opcion }}
                onPress={() => cambiarRadio(opcion)}
                style={[
                  styles.radio,
                  {
                    backgroundColor: radio === opcion ? colores.primary : colores.card,
                    borderColor: radio === opcion ? colores.primary : colores.border,
                  },
                ]}
                testID={`radio-${opcion}-km`}
              >
                <Text style={[styles.radioTexto, { color: radio === opcion ? colores.primaryForeground : colores.foreground }]}>
                  {opcion} km
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={[styles.selectorVista, { backgroundColor: colores.muted }]}>
          <OpcionVista titulo="lista" icono="list" activo={modo === 'lista'} onPress={() => setModo('lista')} />
          <OpcionVista titulo="mapa" icono="map" activo={modo === 'mapa'} onPress={() => setModo('mapa')} />
        </View>

        {lotesQuery.isLoading ? (
          <View style={styles.cargando}>
            <View style={[styles.skeleton, { backgroundColor: colores.muted }]} />
            <View style={[styles.skeleton, { backgroundColor: colores.muted }]} />
          </View>
        ) : lotesQuery.isError ? (
          <MensajeError texto="No pudimos cargar las donaciones cercanas." alReintentar={() => void lotesQuery.refetch()} />
        ) : modo === 'lista' ? (
          lotes.length === 0 ? (
            <Tarjeta style={styles.vacio}>
              <View style={[styles.iconoVacio, { backgroundColor: colores.secondary }]}>
                <Feather name="map-pin" size={22} color={colores.primary} />
              </View>
              <Text style={[styles.tituloTarjeta, { color: colores.foreground }]}>No hay lotes en este radio</Text>
              <Text style={[styles.subtitulo, { color: colores.mutedForeground }]}>
                Prueba con un radio mayor o vuelve a consultar más tarde.
              </Text>
            </Tarjeta>
          ) : (
            <View style={styles.lista}>
              {lotes.map((lote) => (
                <Tarjeta
                  key={lote.id}
                  alPresionar={() => abrirDetalle(lote.id)}
                  etiquetaAccesible={`Ver ${lote.producto} de ${lote.donador_nombre}`}
                  style={styles.lote}
                  testID={`lote-cercano-${lote.id}`}
                >
                  <View style={styles.loteCabecera}>
                    <View style={styles.loteIdentidad}>
                      <View style={[styles.punto, { backgroundColor: colorSemaforo(lote.semaforo) }]} />
                      <Text style={[styles.nombreLote, { color: colores.foreground }]} numberOfLines={1}>
                        {lote.producto}
                      </Text>
                    </View>
                    <Feather name="chevron-right" size={18} color={colores.mutedForeground} />
                  </View>
                  <Text style={[styles.cantidad, { color: colores.foreground }]}>
                    {lote.cantidad} {lote.unidad_medida}
                  </Text>
                  <View style={styles.lotePie}>
                    <View style={styles.donadorFila}>
                      <Feather name="home" size={14} color={colores.mutedForeground} />
                      <Text style={[styles.textoMini, { color: colores.mutedForeground }]} numberOfLines={1}>
                        {lote.donador_nombre}
                      </Text>
                    </View>
                    <View style={styles.distancia}>
                      <Feather name="map-pin" size={13} color={colores.primary} />
                      <Text style={[styles.textoMini, { color: colores.primary }]}>
                        {lote.distancia_km.toFixed(1)} km
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.estadoFila, { borderTopColor: colores.border }]}>
                    <Text style={[styles.textoMini, { color: colores.mutedForeground }]}>
                      {lote.dias_restantes === 0 ? 'Vence hoy' : `${lote.dias_restantes} días para caducar`}
                    </Text>
                    <SemaforoCorto semaforo={lote.semaforo} color={colorSemaforo(lote.semaforo)} />
                  </View>
                </Tarjeta>
              ))}
            </View>
          )
        ) : latitudReceptor === null || longitudReceptor === null ? (
          perfilQuery.isLoading ? (
            <IndicadorCarga texto="Cargando ubicación de tu organización…" />
          ) : perfilQuery.isError ? (
            <MensajeError texto="No pudimos consultar la ubicación de tu organización." alReintentar={() => void perfilQuery.refetch()} />
          ) : (
            <MensajeError texto="Tu perfil no tiene una ubicación registrada. Actualízala para ver los lotes en el mapa." />
          )
        ) : (
          <>
            <MapaCercano
              latitudReceptor={latitudReceptor}
              longitudReceptor={longitudReceptor}
              radioKm={radio}
              lotes={lotes}
              seleccionado={seleccionado}
              colorReceptor={colores.primary}
              colorSemaforo={colorSemaforo}
              alSeleccionar={setSeleccionado}
            />
            {loteSeleccionado ? (
              <Tarjeta
                alPresionar={() => abrirDetalle(loteSeleccionado.id)}
                style={styles.tarjetaMapa}
                testID="resumen-pin-seleccionado"
              >
                <View style={[styles.punto, { backgroundColor: colorSemaforo(loteSeleccionado.semaforo) }]} />
                <View style={styles.resumenMapa}>
                  <Text style={[styles.nombreLote, { color: colores.foreground }]}>{loteSeleccionado.producto}</Text>
                  <Text style={[styles.textoMini, { color: colores.mutedForeground }]}>
                    {loteSeleccionado.cantidad} {loteSeleccionado.unidad_medida} · {loteSeleccionado.donador_nombre}
                  </Text>
                  <Text style={[styles.textoMini, { color: colores.primary }]}>
                    {loteSeleccionado.distancia_km.toFixed(1)} km · {loteSeleccionado.dias_restantes === 0 ? 'vence hoy' : `${loteSeleccionado.dias_restantes} días`}
                  </Text>
                </View>
                <Feather name="chevron-right" size={18} color={colores.mutedForeground} />
              </Tarjeta>
            ) : (
              <Text style={[styles.instruccionMapa, { color: colores.mutedForeground }]}>
                Toca un pin para ver el resumen de la donación.
              </Text>
            )}
            {lotes.length === 0 ? (
              <Tarjeta style={styles.vacioMapa}>
                <Text style={[styles.subtitulo, { color: colores.mutedForeground }]}>
                  No hay lotes disponibles dentro de {radio} km.
                </Text>
              </Tarjeta>
            ) : null}
          </>
        )}
      </ScrollView>
    </ContenedorPantalla>
  );
}

function OpcionVista({
  titulo,
  icono,
  activo,
  onPress,
}: {
  titulo: ModoVista;
  icono: React.ComponentProps<typeof Feather>['name'];
  activo: boolean;
  onPress: () => void;
}) {
  const colores = useColors();
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: activo }}
      onPress={onPress}
      style={[styles.opcion, activo && { backgroundColor: colores.card }]}
      testID={`vista-${titulo}`}
    >
      <Feather name={icono} size={16} color={activo ? colores.primary : colores.mutedForeground} />
      <Text style={[styles.opcionTexto, { color: activo ? colores.foreground : colores.mutedForeground }]}>
        {titulo === 'lista' ? 'Lista' : 'Mapa'}
      </Text>
    </Pressable>
  );
}

function SemaforoCorto({ semaforo, color }: { semaforo: LoteCercano['semaforo']; color: string }) {
  const colores = useColors();
  const etiqueta =
    semaforo === 'normal' ? 'En buen estado' : semaforo === 'proximo' ? 'Próximo a vencer' : 'Crítico';
  return (
    <View style={[styles.semaforo, { backgroundColor: colores.card, borderColor: color }]}>
      <View style={[styles.semaforoPunto, { backgroundColor: color }]} />
      <Text style={[styles.semaforoTexto, { color: colores.foreground }]}>{etiqueta}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 22, paddingBottom: 120, gap: 17 },
  encabezado: { gap: 7 },
  eyebrow: { fontSize: 11, letterSpacing: 1, fontFamily: 'Inter_700Bold' },
  titulo: { fontSize: 29, fontFamily: 'Inter_700Bold' },
  subtitulo: { fontSize: 14, lineHeight: 21, fontFamily: 'Inter_400Regular' },
  conflicto: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, borderWidth: 1, borderRadius: 14, padding: 13 },
  conflictoTexto: { flex: 1, fontSize: 13, lineHeight: 19, fontFamily: 'Inter_600SemiBold' },
  filaRadio: { gap: 9 },
  etiqueta: { fontSize: 14, fontFamily: 'Inter_700Bold' },
  radios: { flexDirection: 'row', gap: 8 },
  radio: { minHeight: 39, paddingHorizontal: 16, borderWidth: 1, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  radioTexto: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  selectorVista: { flexDirection: 'row', padding: 4, borderRadius: 15 },
  opcion: { flex: 1, minHeight: 42, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', borderRadius: 11 },
  opcionTexto: { fontSize: 14, fontFamily: 'Inter_600SemiBold', textTransform: 'capitalize' },
  cargando: { gap: 11 },
  skeleton: { height: 150, borderRadius: 18 },
  lista: { gap: 11 },
  lote: { gap: 10, padding: 15 },
  loteCabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  loteIdentidad: { flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 },
  punto: { width: 13, height: 13, borderRadius: 7 },
  nombreLote: { fontSize: 16, fontFamily: 'Inter_700Bold' },
  cantidad: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  lotePie: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 9 },
  donadorFila: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  distancia: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  textoMini: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  estadoFila: { borderTopWidth: 1, paddingTop: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  semaforo: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderRadius: 16, paddingHorizontal: 8, paddingVertical: 5 },
  semaforoPunto: { width: 7, height: 7, borderRadius: 4 },
  semaforoTexto: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  vacio: { alignItems: 'center', gap: 10, paddingVertical: 28 },
  iconoVacio: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  tituloTarjeta: { fontSize: 17, fontFamily: 'Inter_700Bold' },
  tarjetaMapa: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 14 },
  resumenMapa: { flex: 1, gap: 4 },
  instruccionMapa: { textAlign: 'center', fontSize: 13, fontFamily: 'Inter_400Regular' },
  vacioMapa: { alignItems: 'center' },
});
