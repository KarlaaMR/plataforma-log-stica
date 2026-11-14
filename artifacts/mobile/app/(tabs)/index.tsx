import React from 'react';
import { router, type Href } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Boton } from '@/components/Boton';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { MensajeError } from '@/components/Indicadores';
import { Semaforo } from '@/components/Semaforo';
import { Tarjeta } from '@/components/Tarjeta';
import { useSesion } from '@/context/SessionContext';
import { useColors } from '@/hooks/useColors';
import { getObtenerResumenDonadorQueryKey, useObtenerResumenDonador } from '@workspace/api-client-react';

const ESTILOS_SEMAFORO = {
  critico: 'rojo',
  proximo: 'amarillo',
  normal: 'verde',
  vencido: 'rojo',
} as const;

export default function Inicio() {
  const colores = useColors();
  const { sesion } = useSesion();
  const donador = sesion?.usuario.rol === 'donador';
  const nombre = sesion?.usuario.nombre.split(' ')[0] ?? 'Hola';
  const resumen = useObtenerResumenDonador({ query: { enabled: donador, queryKey: getObtenerResumenDonadorQueryKey() } });
  const datos = resumen.data?.datos;

  if (!donador) {
    return (
      <ContenedorPantalla>
        <ScrollView contentContainerStyle={styles.contenido}>
          <Text style={[styles.eyebrow, { color: colores.primary }]}>ESPACIO DE RECEPTOR</Text>
          <Text style={[styles.titulo, { color: colores.foreground }]}>Hola, {nombre}</Text>
          <Text style={[styles.subtitulo, { color: colores.mutedForeground }]}>
            Conectamos las necesidades de tu organización con alimentos disponibles.
          </Text>
          <Tarjeta style={styles.hero}>
            <View style={[styles.iconoHero, { backgroundColor: colores.secondary }]}>
              <Feather name="map" size={23} color={colores.primary} />
            </View>
            <Text style={[styles.tituloTarjeta, { color: colores.foreground }]}>Encuentra alimentos cerca</Text>
            <Text style={[styles.subtitulo, { color: colores.mutedForeground }]}>
              Explora las opciones para conocer las donaciones que pueden apoyar a tu comunidad.
            </Text>
            <Boton titulo="Ver cerca de mí" icono="map-pin" onPress={() => router.push('/(tabs)/seccion2' as Href)} />
          </Tarjeta>
        </ScrollView>
      </ContenedorPantalla>
    );
  }

  const irInventario = (filtro?: string) =>
    router.push({ pathname: '/(tabs)/seccion2', params: filtro ? { filtro } : {} } as Href);
  const irDonaciones = (vista: 'proceso' | 'historial') =>
    router.push({ pathname: '/(tabs)/donaciones', params: { vista } } as Href);

  return (
    <ContenedorPantalla>
      <ScrollView
        contentContainerStyle={styles.contenido}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={resumen.isRefetching} onRefresh={() => void resumen.refetch()} tintColor={colores.primary} />}
      >
        <View style={styles.encabezado}>
          <View style={styles.marca}>
            <View style={[styles.iconoMarca, { backgroundColor: colores.secondary }]}>
              <Feather name="heart" size={20} color={colores.primary} />
            </View>
            <Text style={[styles.nombreMarca, { color: colores.primary }]}>Red de alimentos</Text>
          </View>
          <Pressable
            accessibilityLabel="Abrir perfil"
            accessibilityRole="button"
            onPress={() => router.push('/(tabs)/perfil' as Href)}
            style={[styles.avatar, { backgroundColor: colores.card }]}
            testID="abrir-perfil"
          >
            <Feather name="user" size={20} color={colores.primary} />
          </Pressable>
        </View>
        <View style={styles.saludo}>
          <Text style={[styles.eyebrow, { color: colores.mutedForeground }]}>ESPACIO DE DONADOR</Text>
          <Text style={[styles.titulo, { color: colores.foreground }]}>Hola, {nombre}</Text>
          <Text style={[styles.subtitulo, { color: colores.mutedForeground }]}>
            Tu inventario puede llegar a quien más lo necesita.
          </Text>
        </View>
        {resumen.isLoading ? (
          <View style={styles.esqueleto}>
            {[0, 1, 2, 3].map((item) => <View key={item} style={[styles.bloqueCarga, { backgroundColor: colores.muted }]} />)}
          </View>
        ) : resumen.isError ? (
          <MensajeError texto="No pudimos cargar tu resumen." alReintentar={() => void resumen.refetch()} />
        ) : datos ? (
          <>
            <View style={styles.cuadricula}>
              <DatoResumen numero={datos.lotes_disponibles} titulo="Lotes disponibles" icono="package" color={colores.primary} onPress={() => irInventario('disponible')} />
              <DatoResumen numero={datos.lotes_criticos} titulo="Lotes críticos" icono="alert-triangle" color={colores.signalRed} onPress={() => irInventario('critico')} />
              <DatoResumen numero={datos.donaciones_en_proceso} titulo="En proceso" icono="refresh-cw" color={colores.signalYellow} onPress={() => irDonaciones('proceso')} />
              <DatoResumen numero={datos.donaciones_entregadas} titulo="Entregadas" icono="check-circle" color={colores.signalGreen} onPress={() => irDonaciones('historial')} />
            </View>
            <Tarjeta style={styles.publicar}>
              <View style={[styles.publicarIcono, { backgroundColor: colores.primary }]}>
                <Feather name="plus" size={22} color={colores.primaryForeground} />
              </View>
              <View style={styles.publicarTexto}>
                <Text style={[styles.tituloTarjeta, { color: colores.foreground }]}>¿Tienes alimentos seguros?</Text>
                <Text style={[styles.subtitulo, { color: colores.mutedForeground }]}>Publícalos y coordinamos el siguiente paso.</Text>
              </View>
              <Boton titulo="Publicar donación" icono="arrow-right" onPress={() => router.push('/(tabs)/seccion3' as Href)} testID="publicar-donacion" />
            </Tarjeta>
            <View style={styles.seccionTitulo}>
              <View>
                <Text style={[styles.tituloSeccion, { color: colores.foreground }]}>Atención prioritaria</Text>
                <Text style={[styles.textoSeccion, { color: colores.mutedForeground }]}>Lotes más próximos a vencer</Text>
              </View>
              <Pressable onPress={() => irInventario('critico')} accessibilityRole="button">
                <Text style={[styles.verTodos, { color: colores.primary }]}>Ver inventario</Text>
              </Pressable>
            </View>
            {datos.lotes_mas_urgentes.length ? datos.lotes_mas_urgentes.slice(0, 3).map((lote) => (
              <Tarjeta key={lote.id} alPresionar={() => router.push(`/lotes/${lote.id}` as Href)} style={styles.loteUrgente}>
                <View style={[styles.marcaUrgencia, { backgroundColor: lote.semaforo === 'normal' ? colores.signalGreen : lote.semaforo === 'proximo' ? colores.signalYellow : colores.signalRed }]} />
                <View style={styles.datosLote}>
                  <Text style={[styles.tituloTarjeta, { color: colores.foreground }]} numberOfLines={1}>{lote.producto}</Text>
                  <Text style={[styles.textoSecundario, { color: colores.mutedForeground }]}>{lote.cantidad} {lote.unidad_medida} · {lote.dias_restantes < 0 ? 'Vencido' : `${lote.dias_restantes} días`}</Text>
                </View>
                <Semaforo estado={ESTILOS_SEMAFORO[lote.semaforo]} texto={lote.semaforo === 'critico' ? 'Crítico' : lote.semaforo === 'proximo' ? 'Próximo' : lote.semaforo === 'vencido' ? 'Vencido' : 'Normal'} />
              </Tarjeta>
            )) : (
              <Tarjeta style={styles.vacioUrgente}>
                <Feather name="check-circle" size={22} color={colores.signalGreen} />
                <Text style={[styles.textoSecundario, { color: colores.mutedForeground }]}>No tienes lotes urgentes. Tu inventario está al día.</Text>
              </Tarjeta>
            )}
          </>
        ) : null}
      </ScrollView>
    </ContenedorPantalla>
  );
}

function DatoResumen({ numero, titulo, icono, color, onPress }: { numero: number; titulo: string; icono: React.ComponentProps<typeof Feather>['name']; color: string; onPress: () => void }) {
  const colores = useColors();
  return (
    <Tarjeta alPresionar={onPress} style={styles.metrica}>
      <View style={styles.metricaCabecera}>
        <Feather name={icono} size={17} color={color} />
        <Feather name="arrow-up-right" size={14} color={colores.mutedForeground} />
      </View>
      <Text style={[styles.numero, { color: colores.foreground }]}>{numero}</Text>
      <Text style={[styles.etiqueta, { color: colores.mutedForeground }]}>{titulo}</Text>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 22, paddingBottom: 120, gap: 20 },
  encabezado: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  marca: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  iconoMarca: { width: 39, height: 39, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  nombreMarca: { fontSize: 14, fontFamily: 'Inter_700Bold' },
  avatar: { width: 42, height: 42, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  saludo: { gap: 8 },
  eyebrow: { fontSize: 11, letterSpacing: 1.1, fontFamily: 'Inter_700Bold' },
  titulo: { fontSize: 31, fontFamily: 'Inter_700Bold' },
  subtitulo: { fontSize: 14, lineHeight: 21, fontFamily: 'Inter_400Regular' },
  cuadricula: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metrica: { width: '48%', flexGrow: 1, minHeight: 122, padding: 15, gap: 8 },
  metricaCabecera: { flexDirection: 'row', justifyContent: 'space-between' },
  numero: { fontSize: 29, lineHeight: 34, fontFamily: 'Inter_700Bold' },
  etiqueta: { fontSize: 12, lineHeight: 16, fontFamily: 'Inter_500Medium' },
  publicar: { gap: 13, padding: 18 },
  publicarIcono: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  publicarTexto: { gap: 5 },
  tituloTarjeta: { fontSize: 16, fontFamily: 'Inter_700Bold' },
  seccionTitulo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 3 },
  tituloSeccion: { fontSize: 20, fontFamily: 'Inter_700Bold' },
  textoSeccion: { fontSize: 13, marginTop: 4, fontFamily: 'Inter_400Regular' },
  verTodos: { fontSize: 13, fontFamily: 'Inter_700Bold' },
  loteUrgente: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 14 },
  marcaUrgencia: { width: 4, alignSelf: 'stretch', borderRadius: 3 },
  datosLote: { flex: 1, gap: 5 },
  textoSecundario: { fontSize: 13, lineHeight: 19, fontFamily: 'Inter_400Regular' },
  vacioUrgente: { flexDirection: 'row', gap: 11, alignItems: 'center' },
  esqueleto: { gap: 10, flexDirection: 'row', flexWrap: 'wrap' },
  bloqueCarga: { width: '48%', height: 116, borderRadius: 18 },
  hero: { gap: 14, marginTop: 12 },
  iconoHero: { width: 47, height: 47, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
