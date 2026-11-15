import React from 'react';
import { router, type Href, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Boton } from '@/components/Boton';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { IndicadorCarga, MensajeError } from '@/components/Indicadores';
import { Semaforo } from '@/components/Semaforo';
import { Tarjeta } from '@/components/Tarjeta';
import { useSesion } from '@/context/SessionContext';
import { useColors } from '@/hooks/useColors';
import {
  getListarLotesCercanosQueryKey,
  getObtenerLoteQueryKey,
  useListarLotesCercanos,
  useObtenerLote,
} from '@workspace/api-client-react';
import type { Lote, LoteCercano } from '@workspace/api-client-react';

const ESTADO_TONO = { critico: 'rojo', proximo: 'amarillo', normal: 'verde', vencido: 'rojo' } as const;
const ETIQUETA_TONO = { critico: 'Crítico', proximo: 'Próximo a vencer', normal: 'En buen estado', vencido: 'Vencido' } as const;
const fechaTexto = (valor: string) => new Date(`${valor}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });

export default function DetalleLote() {
  const colores = useColors();
  const { sesion } = useSesion();
  const { id, radio_km } = useLocalSearchParams<{ id: string; radio_km?: string }>();
  const radio = [5, 10, 20].includes(Number(radio_km)) ? Number(radio_km) : 10;
  const esDonador = sesion?.usuario.rol === 'donador';
  const loteQuery = useObtenerLote(id, { query: { enabled: Boolean(id) && esDonador, queryKey: getObtenerLoteQueryKey(id) } });
  const cercanosQuery = useListarLotesCercanos(
    { radio_km: radio },
    { query: { enabled: Boolean(id) && !esDonador, queryKey: getListarLotesCercanosQueryKey({ radio_km: radio }) } },
  );
  const lote = loteQuery.data?.datos;
  const loteCercano = cercanosQuery.data?.datos.find((item) => item.id === id);
  return (
    <ContenedorPantalla>
      <ScrollView contentContainerStyle={styles.contenido}>
        <View style={styles.encabezado}>
          <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={() => router.back()} style={[styles.volver, { backgroundColor: colores.card, borderColor: colores.border }]}><Feather name="arrow-left" size={20} color={colores.foreground} /></Pressable>
          <Text style={[styles.titulo, { color: colores.foreground }]}>Detalle del lote</Text>
        </View>
        {esDonador ? (
          loteQuery.isLoading ? <IndicadorCarga texto="Cargando lote…" /> : loteQuery.isError ? <MensajeError texto="No pudimos cargar este lote." alReintentar={() => void loteQuery.refetch()} /> : lote ? <DetalleContenido lote={lote} /> : (
            <Tarjeta style={styles.noEncontrado}>
              <Feather name="archive" size={24} color={colores.mutedForeground} />
              <Text style={[styles.textoNoEncontrado, { color: colores.mutedForeground }]}>No encontramos este lote. Puede que ya no esté disponible.</Text>
              <Pressable accessibilityRole="button" onPress={() => router.back()} testID="volver-inventario">
                <Text style={[styles.enlace, { color: colores.primary }]}>Volver al inventario</Text>
              </Pressable>
            </Tarjeta>
          )
        ) : (
          cercanosQuery.isLoading ? <IndicadorCarga texto="Cargando donación…" /> : cercanosQuery.isError ? <MensajeError texto="No pudimos cargar esta donación." alReintentar={() => void cercanosQuery.refetch()} /> : loteCercano ? <DetalleLoteReceptor lote={loteCercano} radio={radio} /> : (
          <Tarjeta style={styles.noEncontrado}>
            <Feather name="archive" size={24} color={colores.mutedForeground} />
            <Text style={[styles.textoNoEncontrado, { color: colores.mutedForeground }]}>Esta donación ya no aparece en tu radio de búsqueda.</Text>
            <Pressable accessibilityRole="button" onPress={() => router.replace('/(tabs)/seccion2' as Href)} testID="volver-cerca-de-mi">
              <Text style={[styles.enlace, { color: colores.primary }]}>Volver a Cerca de mí</Text>
            </Pressable>
          </Tarjeta>
          )
        )}
      </ScrollView>
    </ContenedorPantalla>
  );
}

function DetalleLoteReceptor({ lote, radio }: { lote: LoteCercano; radio: number }) {
  const colores = useColors();
  const fechaCaducidad = new Date(`${lote.fecha_caducidad.slice(0, 10)}T12:00:00`).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const llamar = () => {
    if (lote.donador_telefono) void Linking.openURL(`tel:${lote.donador_telefono}`);
  };
  const tono = lote.semaforo === 'normal' ? 'verde' : lote.semaforo === 'proximo' ? 'amarillo' : 'rojo';
  const estado = lote.semaforo === 'normal' ? 'En buen estado' : lote.semaforo === 'proximo' ? 'Próximo a vencer' : 'Crítico';

  return (
    <View style={styles.detalle}>
      <Tarjeta style={styles.producto}>
        <View style={[styles.icono, { backgroundColor: colores.secondary }]}>
          <Feather name="package" size={23} color={colores.primary} />
        </View>
        <Text style={[styles.nombre, { color: colores.foreground }]}>{lote.producto}</Text>
        <Text style={[styles.categoria, { color: colores.mutedForeground }]}>{lote.categoria}</Text>
        <Semaforo estado={tono} texto={estado} />
      </Tarjeta>
      <Tarjeta style={styles.datos}>
        <Dato etiqueta="Cantidad disponible" valor={`${lote.cantidad} ${lote.unidad_medida}`} />
        <Dato etiqueta="Fecha de caducidad" valor={fechaCaducidad} />
        <Dato etiqueta="Distancia" valor={`${lote.distancia_km.toFixed(1)} km`} />
        <Dato etiqueta="Donador" valor={lote.donador_nombre} ultimo />
      </Tarjeta>
      <Tarjeta style={styles.contactoDonador}>
        <Text style={[styles.seccionTitulo, { color: colores.foreground }]}>Datos del donador</Text>
        <View style={styles.contactoFila}>
          <Feather name="map-pin" size={17} color={colores.primary} />
          <Text style={[styles.contactoTexto, { color: colores.mutedForeground }]}>{lote.donador_direccion}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Llamar al donador ${lote.donador_nombre}`}
          onPress={llamar}
          style={[styles.telefono, { backgroundColor: colores.secondary }]}
          testID="llamar-donador"
        >
          <Feather name="phone" size={17} color={colores.primary} />
          <Text style={[styles.telefonoTexto, { color: colores.primary }]}>{lote.donador_telefono}</Text>
          <Text style={[styles.llamarTexto, { color: colores.primary }]}>Llamar</Text>
        </Pressable>
      </Tarjeta>
      <Boton
        titulo="Solicitar donación"
        icono="heart"
        onPress={() => router.push({
          pathname: '/donaciones/solicitar/[id]',
          params: { id: lote.id, radio_km: String(radio) },
        } as Href)}
        testID="solicitar-donacion"
      />
    </View>
  );
}

function DetalleContenido({ lote }: { lote: Lote }) {
  const colores = useColors();
  const estado = lote.semaforo;
  const estadoLote = lote.estatus === 'disponible' ? 'Disponible' : lote.estatus === 'asignado' ? 'Asignado' : lote.estatus === 'entregado' ? 'Entregado' : 'Vencido';
  return (
    <View style={styles.detalle}>
      <Tarjeta style={styles.producto}>
        <View style={[styles.icono, { backgroundColor: colores.secondary }]}><Feather name="package" size={23} color={colores.primary} /></View>
        <Text style={[styles.nombre, { color: colores.foreground }]}>{lote.producto}</Text>
        <Text style={[styles.categoria, { color: colores.mutedForeground }]}>{lote.categoria}</Text>
        <Semaforo estado={ESTADO_TONO[estado]} texto={ETIQUETA_TONO[estado]} />
      </Tarjeta>
      <Tarjeta style={styles.datos}>
        <Dato etiqueta="Cantidad disponible" valor={`${lote.cantidad} ${lote.unidad_medida}`} />
        <Dato etiqueta="Fecha de caducidad" valor={fechaTexto(lote.fecha_caducidad)} />
        <Dato etiqueta="Tiempo restante" valor={lote.dias_restantes < 0 ? `Venció hace ${Math.abs(lote.dias_restantes)} días` : lote.dias_restantes === 0 ? 'Vence hoy' : `${lote.dias_restantes} días`} />
        <Dato etiqueta="Estado del lote" valor={estadoLote} ultimo />
      </Tarjeta>
      <View style={[styles.nota, { backgroundColor: colores.secondary }]}>
        <Feather name="info" size={17} color={colores.primary} />
        <Text style={[styles.notaTexto, { color: colores.secondaryForeground }]}>Los lotes se muestran priorizando los alimentos con fecha de caducidad más cercana.</Text>
      </View>
    </View>
  );
}

function Dato({ etiqueta, valor, ultimo }: { etiqueta: string; valor: string; ultimo?: boolean }) {
  const colores = useColors();
  return <View style={[styles.dato, !ultimo && { borderBottomColor: colores.border, borderBottomWidth: 1 }]}><Text style={[styles.etiqueta, { color: colores.mutedForeground }]}>{etiqueta}</Text><Text style={[styles.valor, { color: colores.foreground }]}>{valor}</Text></View>;
}

const styles = StyleSheet.create({
  contenido: { padding: 22, paddingBottom: 40, gap: 20 },
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  volver: { width: 43, height: 43, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontSize: 22, fontFamily: 'Inter_700Bold' },
  detalle: { gap: 14 },
  producto: { alignItems: 'center', gap: 10, paddingVertical: 25 },
  icono: { width: 58, height: 58, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  nombre: { fontSize: 23, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  categoria: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  datos: { paddingVertical: 4 },
  dato: { paddingVertical: 15, gap: 5 },
  etiqueta: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  valor: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  nota: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 15, alignItems: 'flex-start' },
  notaTexto: { flex: 1, fontSize: 13, lineHeight: 19, fontFamily: 'Inter_500Medium' },
  noEncontrado: { alignItems: 'center', gap: 12, padding: 24 },
  textoNoEncontrado: { fontSize: 14, lineHeight: 20, textAlign: 'center', fontFamily: 'Inter_400Regular' },
  enlace: { fontSize: 14, fontFamily: 'Inter_700Bold' },
  contactoDonador: { gap: 12 },
  seccionTitulo: { fontSize: 16, fontFamily: 'Inter_700Bold' },
  contactoFila: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  contactoTexto: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: 'Inter_400Regular' },
  telefono: { minHeight: 49, borderRadius: 14, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 9 },
  telefonoTexto: { flex: 1, fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  llamarTexto: { fontSize: 13, fontFamily: 'Inter_700Bold' },
});
