import React, { useState } from 'react';
import { router, type Href, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { IndicadorCarga, MensajeError } from '@/components/Indicadores';
import { PantallaMarcador } from '@/components/PantallaMarcador';
import { Semaforo } from '@/components/Semaforo';
import { Tarjeta } from '@/components/Tarjeta';
import { useSesion } from '@/context/SessionContext';
import { useColors } from '@/hooks/useColors';
import { getListarLotesQueryKey, useListarLotes } from '@workspace/api-client-react';
import type { EstatusLote, Lote } from '@workspace/api-client-react';

type Filtro = 'todos' | 'disponible' | 'asignado' | 'vencido' | 'critico';
const FILTROS: { key: Filtro; titulo: string; estatus?: EstatusLote }[] = [
  { key: 'todos', titulo: 'Todos' },
  { key: 'disponible', titulo: 'Disponibles', estatus: 'disponible' },
  { key: 'asignado', titulo: 'Asignados', estatus: 'asignado' },
  { key: 'vencido', titulo: 'Vencidos', estatus: 'vencido' },
];
const TONO = { critico: 'rojo', proximo: 'amarillo', normal: 'verde', vencido: 'rojo' } as const;
const TEXTO_TONO = { critico: 'Crítico', proximo: 'Próximo', normal: 'Normal', vencido: 'Vencido' } as const;

export default function SegundaSeccion() {
  const colores = useColors();
  const { sesion } = useSesion();
  const params = useLocalSearchParams<{ filtro?: string }>();
  const donador = sesion?.usuario.rol === 'donador';
  const [filtroLocal, setFiltroLocal] = useState<Filtro>(
    params.filtro === 'critico' ? 'critico' : params.filtro === 'disponible' ? 'disponible' : 'todos',
  );
  const filtro = params.filtro && params.filtro !== filtroLocal
    ? (params.filtro as Filtro)
    : filtroLocal;
  const seleccion = FILTROS.find((item) => item.key === filtro);
  const parametrosLotes = seleccion?.estatus ? { estatus: seleccion.estatus } : undefined;
  const query = useListarLotes(parametrosLotes, { query: { enabled: donador, queryKey: getListarLotesQueryKey(parametrosLotes) } });
  const lotes = query.data?.datos ?? [];
  const visibles = filtro === 'critico' ? lotes.filter((lote) => lote.semaforo === 'critico') : lotes;

  if (!donador) {
    return <PantallaMarcador titulo="Cerca de mí" fase="Fase 6" detalle="Aquí podrás encontrar donaciones y organizaciones cercanas." icono="map-pin" />;
  }

  return (
    <ContenedorPantalla>
      <ScrollView
        contentContainerStyle={styles.contenido}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colores.primary} />}
      >
        <View style={styles.encabezado}>
          <View>
            <Text style={[styles.eyebrow, { color: colores.primary }]}>TU ORGANIZACIÓN</Text>
            <Text style={[styles.titulo, { color: colores.foreground }]}>Inventario</Text>
            <Text style={[styles.texto, { color: colores.mutedForeground }]}>Ordenado por fecha de caducidad.</Text>
          </View>
          <View style={[styles.contador, { backgroundColor: colores.secondary }]}>
            <Text style={[styles.contadorNumero, { color: colores.primary }]}>{visibles.length}</Text>
            <Text style={[styles.contadorTexto, { color: colores.secondaryForeground }]}>lotes</Text>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtros}>
          {FILTROS.map((item) => (
            <FiltroChip key={item.key} titulo={item.titulo} activo={filtro === item.key} onPress={() => { setFiltroLocal(item.key); router.setParams({ filtro: item.key === 'todos' ? undefined : item.key }); }} />
          ))}
          <FiltroChip titulo="Urgentes" activo={filtro === 'critico'} onPress={() => { setFiltroLocal('critico'); router.setParams({ filtro: 'critico' }); }} urgente />
        </ScrollView>
        {query.isLoading ? (
          <View style={styles.cargando}><View style={[styles.skeleton, { backgroundColor: colores.muted }]} /><View style={[styles.skeleton, { backgroundColor: colores.muted }]} /></View>
        ) : query.isError ? (
          <MensajeError texto="No pudimos cargar tu inventario." alReintentar={() => void query.refetch()} />
        ) : visibles.length === 0 ? (
          <Tarjeta style={styles.vacio}>
            <View style={[styles.vacioIcono, { backgroundColor: colores.secondary }]}><Feather name="archive" size={22} color={colores.primary} /></View>
            <Text style={[styles.tituloTarjeta, { color: colores.foreground }]}>{filtro === 'critico' ? 'Sin lotes urgentes' : 'Tu inventario está vacío'}</Text>
            <Text style={[styles.texto, { color: colores.mutedForeground }]}>{filtro === 'critico' ? 'No hay alimentos que requieran atención prioritaria.' : 'Publica alimentos seguros para que las organizaciones puedan encontrarlos.'}</Text>
          </Tarjeta>
        ) : (
          <View style={styles.lista}>
            {visibles.map((lote) => <LoteFila key={lote.id} lote={lote} onPress={() => router.push(`/lotes/${lote.id}` as Href)} />)}
          </View>
        )}
      </ScrollView>
    </ContenedorPantalla>
  );
}

function FiltroChip({ titulo, activo, urgente, onPress }: { titulo: string; activo: boolean; urgente?: boolean; onPress: () => void }) {
  const colores = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: activo }} onPress={onPress} style={[styles.chip, { backgroundColor: activo ? (urgente ? colores.destructive : colores.primary) : colores.card, borderColor: activo ? 'transparent' : colores.border }]}>
      <Text style={[styles.chipTexto, { color: activo ? colores.primaryForeground : colores.foreground }]}>{titulo}</Text>
    </Pressable>
  );
}

function LoteFila({ lote, onPress }: { lote: Lote; onPress: () => void }) {
  const colores = useColors();
  const color = lote.semaforo === 'normal' ? colores.signalGreen : lote.semaforo === 'proximo' ? colores.signalYellow : colores.signalRed;
  return (
    <Tarjeta alPresionar={onPress} style={styles.lote} etiquetaAccesible={`Detalle de ${lote.producto}`}>
      <View style={[styles.semaforoPunto, { backgroundColor: color }]} />
      <View style={styles.loteContenido}>
        <View style={styles.loteLinea}>
          <Text style={[styles.nombreLote, { color: colores.foreground }]} numberOfLines={1}>{lote.producto}</Text>
          <Feather name="chevron-right" size={19} color={colores.mutedForeground} />
        </View>
        <Text style={[styles.texto, { color: colores.mutedForeground }]}>{lote.cantidad} {lote.unidad_medida} · {lote.categoria}</Text>
        <View style={styles.lotePie}>
          <Text style={[styles.textoFecha, { color: lote.dias_restantes <= 2 ? colores.destructive : colores.mutedForeground }]}>
            {lote.dias_restantes < 0 ? `Venció hace ${Math.abs(lote.dias_restantes)} días` : lote.dias_restantes === 0 ? 'Vence hoy' : `${lote.dias_restantes} días restantes`}
          </Text>
          <Semaforo estado={TONO[lote.semaforo]} texto={TEXTO_TONO[lote.semaforo]} />
        </View>
      </View>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 22, paddingBottom: 120, gap: 18 },
  encabezado: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { fontSize: 11, letterSpacing: 1, fontFamily: 'Inter_700Bold', marginBottom: 6 },
  titulo: { fontSize: 29, fontFamily: 'Inter_700Bold' },
  texto: { fontSize: 14, lineHeight: 20, fontFamily: 'Inter_400Regular', marginTop: 4 },
  contador: { minWidth: 62, height: 62, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  contadorNumero: { fontSize: 23, fontFamily: 'Inter_700Bold' },
  contadorTexto: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  filtros: { gap: 8, paddingVertical: 3 },
  chip: { minHeight: 42, paddingHorizontal: 16, borderWidth: 1, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  chipTexto: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  lista: { gap: 11 },
  lote: { flexDirection: 'row', gap: 12, padding: 0, overflow: 'hidden' },
  semaforoPunto: { width: 14, height: 14, borderRadius: 7, marginTop: 2 },
  loteContenido: { flex: 1, paddingVertical: 15, paddingRight: 14, gap: 6 },
  loteLinea: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  nombreLote: { flex: 1, fontSize: 16, fontFamily: 'Inter_700Bold' },
  lotePie: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 4 },
  textoFecha: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  vacio: { alignItems: 'center', gap: 10, paddingVertical: 30, marginTop: 12 },
  vacioIcono: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  tituloTarjeta: { fontSize: 17, fontFamily: 'Inter_700Bold' },
  cargando: { gap: 12 },
  skeleton: { height: 122, borderRadius: 18 },
  receptor: { flex: 1, padding: 28, alignItems: 'center', justifyContent: 'center', gap: 14 },
});
