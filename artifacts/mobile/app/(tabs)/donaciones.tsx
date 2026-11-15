import React, { useState } from 'react';
import { router, type Href, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { MensajeError } from '@/components/Indicadores';
import { Tarjeta } from '@/components/Tarjeta';
import { useSesion } from '@/context/SessionContext';
import { useColors } from '@/hooks/useColors';
import { getListarDonacionesQueryKey, useListarDonaciones } from '@workspace/api-client-react';
import type { Donacion } from '@workspace/api-client-react';

type Pestaña = 'proceso' | 'historial';

export default function Donaciones() {
  const colores = useColors();
  const { sesion } = useSesion();
  const params = useLocalSearchParams<{ vista?: string }>();
  const donador = sesion?.usuario.rol === 'donador';
  const receptor = sesion?.usuario.rol === 'receptor';
  const [vistaLocal, setVistaLocal] = useState<Pestaña>(params.vista === 'historial' ? 'historial' : 'proceso');
  const vista: Pestaña = params.vista === 'historial' ? 'historial' : params.vista === 'proceso' ? 'proceso' : vistaLocal;
  const query = useListarDonaciones({ query: { enabled: Boolean(sesion), queryKey: getListarDonacionesQueryKey() } });
  const donaciones = query.data?.datos ?? [];
  const visibles = donaciones.filter((d) => vista === 'proceso' ? d.estado === 'asignada' || d.estado === 'recolectada' : d.estado === 'entregada' || d.estado === 'cancelada');

  const cambiarVista = (tab: Pestaña) => {
    setVistaLocal(tab);
    router.setParams({ vista: tab });
  };

  return (
    <ContenedorPantalla>
      <ScrollView
        contentContainerStyle={styles.contenido}
        refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colores.primary} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.encabezado}>
          <Text style={[styles.eyebrow, { color: colores.primary }]}>SEGUIMIENTO</Text>
          <Text style={[styles.titulo, { color: colores.foreground }]}>{receptor ? 'Mis donaciones' : 'Donaciones'}</Text>
          <Text style={[styles.texto, { color: colores.mutedForeground }]}>
            {receptor ? 'Sigue los alimentos que llegarán a tu organización.' : 'Cada entrega acerca alimentos a una comunidad.'}
          </Text>
        </View>
        <View style={[styles.tabs, { backgroundColor: colores.muted }]}>
          <Tab titulo="En proceso" activo={vista === 'proceso'} onPress={() => cambiarVista('proceso')} />
          <Tab titulo="Historial" activo={vista === 'historial'} onPress={() => cambiarVista('historial')} />
        </View>
        {query.isLoading ? (
          <View style={styles.lista}>{[0, 1, 2].map((i) => <View key={i} style={[styles.skeleton, { backgroundColor: colores.muted }]} />)}</View>
        ) : query.isError ? (
          <MensajeError texto="No pudimos cargar tus donaciones." alReintentar={() => void query.refetch()} />
        ) : visibles.length === 0 ? (
          <Tarjeta style={styles.vacio}>
            <View style={[styles.vacioIcono, { backgroundColor: colores.secondary }]}><Feather name={vista === 'proceso' ? 'truck' : 'archive'} size={22} color={colores.primary} /></View>
            <Text style={[styles.tituloTarjeta, { color: colores.foreground }]}>
              {vista === 'proceso'
                ? receptor ? 'Aún no has solicitado donaciones' : 'Sin entregas en curso'
                : 'Aún no hay historial'}
            </Text>
            <Text style={[styles.texto, { color: colores.mutedForeground }]}>
              {vista === 'proceso'
                ? receptor ? 'Cuando un donador acepte tu solicitud, el seguimiento aparecerá aquí.' : 'Cuando una organización solicite tus alimentos, el seguimiento aparecerá aquí.'
                : receptor ? 'Las donaciones recibidas aparecerán aquí.' : 'Las donaciones completadas aparecerán aquí.'}
            </Text>
          </Tarjeta>
        ) : (
          <View style={styles.lista}>
            {visibles.map((donacion) => <DonacionFila key={donacion.id} donacion={donacion} onPress={() => router.push(`/donaciones/${donacion.id}` as Href)} />)}
          </View>
        )}
      </ScrollView>
    </ContenedorPantalla>
  );
}

function Tab({ titulo, activo, onPress }: { titulo: string; activo: boolean; onPress: () => void }) {
  const colores = useColors();
  return <Pressable accessibilityRole="tab" accessibilityState={{ selected: activo }} onPress={onPress} style={[styles.tab, activo && { backgroundColor: colores.card }]}><Text style={[styles.tabTexto, { color: activo ? colores.foreground : colores.mutedForeground }]}>{titulo}</Text></Pressable>;
}

function DonacionFila({ donacion, onPress }: { donacion: Donacion; onPress: () => void }) {
  const colores = useColors();
  const etapas = ['asignada', 'recolectada', 'entregada'] as const;
  const indexEstado = etapas.indexOf(donacion.estado as typeof etapas[number]);
  const completada = donacion.estado === 'entregada';
  return (
    <Tarjeta alPresionar={onPress} style={styles.donacion}>
      <View style={styles.filaTitulo}>
        <View style={styles.donacionIdentidad}>
          <View style={[styles.avatar, { backgroundColor: colores.secondary }]}><Feather name="package" size={18} color={colores.primary} /></View>
          <View style={styles.identidadTexto}>
            <Text style={[styles.nombre, { color: colores.foreground }]} numberOfLines={1}>{donacion.producto}</Text>
            <Text style={[styles.textoMini, { color: colores.mutedForeground }]} numberOfLines={1}>{donacion.contraparte_nombre}</Text>
          </View>
        </View>
        <Feather name="chevron-right" size={19} color={colores.mutedForeground} />
      </View>
      <Text style={[styles.cantidad, { color: colores.foreground }]}>{donacion.cantidad_asignada} {donacion.unidad_medida}</Text>
      <View style={styles.progreso}>
        {etapas.map((etapa, index) => {
          const activo = completada || index <= indexEstado;
          return (
            <View key={etapa} style={styles.paso}>
              <View style={[styles.punto, { backgroundColor: activo ? colores.primary : colores.border }]} />
              {index < etapas.length - 1 ? <View style={[styles.conector, { backgroundColor: (completada || index < indexEstado) ? colores.primary : colores.border }]} /> : null}
              <Text style={[styles.pasoTexto, { color: activo ? colores.foreground : colores.mutedForeground }]}>{etapa === 'asignada' ? 'Asignada' : etapa === 'recolectada' ? 'Recolectada' : 'Entregada'}</Text>
            </View>
          );
        })}
      </View>
      <View style={[styles.pie, { borderTopColor: colores.border }]}>
        <Text style={[styles.textoMini, { color: colores.mutedForeground }]}>{completada ? 'Entrega completada' : donacion.estado === 'recolectada' ? 'Alimentos recolectados' : 'Pendiente de recolección'}</Text>
        <Feather name={completada ? 'check-circle' : 'clock'} size={16} color={completada ? colores.signalGreen : colores.signalYellow} />
      </View>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 22, paddingBottom: 120, gap: 18 },
  encabezado: { gap: 7 },
  eyebrow: { fontSize: 11, letterSpacing: 1.1, fontFamily: 'Inter_700Bold' },
  titulo: { fontSize: 29, fontFamily: 'Inter_700Bold' },
  texto: { fontSize: 14, lineHeight: 21, fontFamily: 'Inter_400Regular' },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: 16 },
  tab: { flex: 1, minHeight: 43, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  tabTexto: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  lista: { gap: 12 },
  donacion: { gap: 14, padding: 16 },
  filaTitulo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  donacionIdentidad: { flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 },
  avatar: { width: 42, height: 42, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  identidadTexto: { flex: 1, gap: 4 },
  nombre: { fontSize: 16, fontFamily: 'Inter_700Bold' },
  textoMini: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  cantidad: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  progreso: { flexDirection: 'row', alignItems: 'flex-start' },
  paso: { flex: 1, alignItems: 'flex-start', position: 'relative' },
  punto: { width: 11, height: 11, borderRadius: 6, zIndex: 2 },
  conector: { position: 'absolute', height: 2, left: 11, right: 0, top: 4.5 },
  pasoTexto: { marginTop: 7, fontSize: 10, fontFamily: 'Inter_500Medium' },
  pie: { borderTopWidth: 1, paddingTop: 11, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  vacio: { alignItems: 'center', gap: 10, paddingVertical: 30 },
  vacioIcono: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  tituloTarjeta: { fontSize: 17, fontFamily: 'Inter_700Bold' },
  skeleton: { height: 196, borderRadius: 18 },
  receptor: { flex: 1, padding: 28, alignItems: 'center', justifyContent: 'center', gap: 14 },
});
