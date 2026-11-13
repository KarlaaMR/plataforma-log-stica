import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useObtenerPerfil } from '@workspace/api-client-react';
import { Boton } from '@/components/Boton';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { IndicadorCarga, MensajeError } from '@/components/Indicadores';
import { MapaUbicacion } from '@/components/MapaUbicacion';
import { Tarjeta } from '@/components/Tarjeta';
import { useSesion } from '@/context/SessionContext';
import { useColors } from '@/hooks/useColors';
import { obtenerMensajeError } from '@/services/api';

const TIPOS: Record<string, string> = {
  supermercado: 'Supermercado',
  restaurante: 'Restaurante',
  central_abasto: 'Central de abasto',
  productor: 'Productor',
  banco_alimentos: 'Banco de alimentos',
  albergue: 'Albergue',
  comedor: 'Comedor',
};

export default function Perfil() {
  const colores = useColors();
  const { sesion, cerrarSesion } = useSesion();
  const perfilQuery = useObtenerPerfil({
    query: { enabled: Boolean(sesion), retry: 1 },
  });
  const perfil = perfilQuery.data?.datos;

  return (
    <ContenedorPantalla>
      <ScrollView
        contentContainerStyle={styles.contenido}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.titulo, { color: colores.foreground }]}>Perfil</Text>
        <Text style={[styles.subtitulo, { color: colores.mutedForeground }]}>
          Datos de la organización
        </Text>

        {perfilQuery.isLoading ? (
          <IndicadorCarga texto="Cargando perfil…" />
        ) : perfilQuery.error ? (
          <MensajeError
            texto={obtenerMensajeError(perfilQuery.error, 'No se pudo cargar el perfil.')}
            alReintentar={() => void perfilQuery.refetch()}
          />
        ) : perfil ? (
          <>
            <Tarjeta style={styles.tarjeta}>
              <View style={styles.encabezadoOrganizacion}>
                <View style={[styles.iconoOrg, { backgroundColor: colores.secondary }]}>
                  <Feather
                    name={perfil.rol === 'donador' ? 'package' : 'home'}
                    size={23}
                    color={colores.primary}
                  />
                </View>
                <View style={styles.nombreOrg}>
                  <Text style={[styles.nombre, { color: colores.foreground }]}>
                    {perfil.nombre_organizacion ?? perfil.nombre}
                  </Text>
                  <Text style={[styles.tipo, { color: colores.mutedForeground }]}>
                    {perfil.tipo ? TIPOS[perfil.tipo] ?? perfil.tipo : 'Organización'}
                  </Text>
                </View>
              </View>
              <View style={[styles.divisor, { backgroundColor: colores.border }]} />
              <Detalle
                icono="user"
                etiqueta="Persona responsable"
                valor={perfil.nombre}
              />
              <Detalle
                icono="mail"
                etiqueta="Correo"
                valor={perfil.correo}
              />
              <Detalle
                icono="phone"
                etiqueta="Teléfono"
                valor={perfil.telefono ?? 'Sin teléfono'}
              />
              <Detalle
                icono="map-pin"
                etiqueta="Dirección"
                valor={perfil.direccion ?? 'Sin dirección'}
              />
              {perfil.rol === 'receptor' ? (
                <Detalle
                  icono="users"
                  etiqueta="Capacidad de atención"
                  valor={
                    perfil.capacidad
                      ? `${perfil.capacidad} personas`
                      : 'Sin capacidad registrada'
                  }
                />
              ) : null}
            </Tarjeta>

            <Text style={[styles.tituloSeccion, { color: colores.foreground }]}>
              Ubicación
            </Text>
            {typeof perfil.latitud === 'number' &&
            typeof perfil.longitud === 'number' ? (
              <MapaUbicacion
                latitud={perfil.latitud}
                longitud={perfil.longitud}
              />
            ) : (
              <MensajeError texto="Este perfil no tiene una ubicación registrada." />
            )}
          </>
        ) : (
          <MensajeError texto="No encontramos los datos del perfil." />
        )}

        <Boton
          titulo="Cerrar sesión"
          variante="peligro"
          icono="log-out"
          onPress={() => void cerrarSesion()}
          testID="cerrar-sesion"
        />
      </ScrollView>
    </ContenedorPantalla>
  );
}

function Detalle({
  icono,
  etiqueta,
  valor,
}: {
  icono: React.ComponentProps<typeof Feather>['name'];
  etiqueta: string;
  valor: string;
}) {
  const colores = useColors();
  return (
    <View style={styles.detalle}>
      <Feather name={icono} size={17} color={colores.mutedForeground} />
      <View style={styles.detalleTexto}>
        <Text style={[styles.etiqueta, { color: colores.mutedForeground }]}>
          {etiqueta}
        </Text>
        <Text style={[styles.valor, { color: colores.foreground }]}>{valor}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 22, paddingBottom: 112, gap: 16 },
  titulo: { fontSize: 30, fontFamily: 'Inter_700Bold' },
  subtitulo: { marginTop: -9, fontSize: 15, fontFamily: 'Inter_400Regular' },
  tarjeta: { gap: 16, padding: 18 },
  encabezadoOrganizacion: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconoOrg: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nombreOrg: { flex: 1, gap: 4 },
  nombre: { fontSize: 17, fontFamily: 'Inter_700Bold' },
  tipo: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  divisor: { height: 1 },
  detalle: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  detalleTexto: { flex: 1, gap: 3 },
  etiqueta: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  valor: { fontSize: 14, lineHeight: 20, fontFamily: 'Inter_600SemiBold' },
  tituloSeccion: { marginTop: 5, fontSize: 18, fontFamily: 'Inter_700Bold' },
});
