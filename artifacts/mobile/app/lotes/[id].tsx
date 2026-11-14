import React from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { IndicadorCarga, MensajeError } from '@/components/Indicadores';
import { Semaforo } from '@/components/Semaforo';
import { Tarjeta } from '@/components/Tarjeta';
import { useColors } from '@/hooks/useColors';
import { getObtenerLoteQueryKey, useObtenerLote } from '@workspace/api-client-react';
import type { Lote } from '@workspace/api-client-react';

const ESTADO_TONO = { critico: 'rojo', proximo: 'amarillo', normal: 'verde', vencido: 'rojo' } as const;
const ETIQUETA_TONO = { critico: 'Crítico', proximo: 'Próximo a vencer', normal: 'En buen estado', vencido: 'Vencido' } as const;
const fechaTexto = (valor: string) => new Date(`${valor}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });

export default function DetalleLote() {
  const colores = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useObtenerLote(id, { query: { enabled: !!id, queryKey: getObtenerLoteQueryKey(id) } });
  const lote = query.data?.datos;
  return (
    <ContenedorPantalla>
      <ScrollView contentContainerStyle={styles.contenido}>
        <View style={styles.encabezado}>
          <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={() => router.back()} style={[styles.volver, { backgroundColor: colores.card, borderColor: colores.border }]}><Feather name="arrow-left" size={20} color={colores.foreground} /></Pressable>
          <Text style={[styles.titulo, { color: colores.foreground }]}>Detalle del lote</Text>
        </View>
        {query.isLoading ? <IndicadorCarga texto="Cargando lote…" /> : query.isError ? <MensajeError texto="No pudimos cargar este lote." alReintentar={() => void query.refetch()} /> : lote ? <DetalleContenido lote={lote} /> : (
          <Tarjeta style={styles.noEncontrado}>
            <Feather name="archive" size={24} color={colores.mutedForeground} />
            <Text style={[styles.textoNoEncontrado, { color: colores.mutedForeground }]}>No encontramos este lote. Puede que ya no esté disponible.</Text>
            <Pressable accessibilityRole="button" onPress={() => router.back()} testID="volver-inventario">
              <Text style={[styles.enlace, { color: colores.primary }]}>Volver al inventario</Text>
            </Pressable>
          </Tarjeta>
        )}
      </ScrollView>
    </ContenedorPantalla>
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
});
