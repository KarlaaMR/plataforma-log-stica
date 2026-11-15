import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Boton } from '@/components/Boton';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { DialogoConfirmacion } from '@/components/DialogoConfirmacion';
import { IndicadorCarga, MensajeError } from '@/components/Indicadores';
import { Tarjeta } from '@/components/Tarjeta';
import { useSesion } from '@/context/SessionContext';
import { useColors } from '@/hooks/useColors';
import { obtenerMensajeError } from '@/services/api';
import {
  getListarDonacionesQueryKey,
  getListarLotesCercanosQueryKey,
  getObtenerResumenDonadorQueryKey,
  getObtenerResumenReceptorQueryKey,
  useCancelarDonacion,
  useConfirmarEntregaDonacion,
  useConfirmarRecepcionDonacion,
  useListarDonaciones,
} from '@workspace/api-client-react';
import type { Donacion } from '@workspace/api-client-react';

function fechaTexto(valor: string | null) {
  if (!valor) return 'Pendiente';
  return new Date(`${valor.slice(0, 10)}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function DetalleDonacion() {
  const colores = useColors();
  const { sesion } = useSesion();
  const esDonador = sesion?.usuario.rol === 'donador';
  const { id } = useLocalSearchParams<{ id: string }>();
  const cliente = useQueryClient();
  const query = useListarDonaciones();
  const donacion = query.data?.datos.find((item) => item.id === id);
  const confirmar = useConfirmarEntregaDonacion();
  const recibir = useConfirmarRecepcionDonacion();
  const cancelar = useCancelarDonacion();
  const [errorAccion, setErrorAccion] = useState('');
  const [mostrarConfirmacionCancelar, setMostrarConfirmacionCancelar] = useState(false);

  const invalidarDatos = async () => {
    await Promise.all([
      cliente.invalidateQueries({ queryKey: getListarDonacionesQueryKey() }),
      cliente.invalidateQueries({ queryKey: getObtenerResumenDonadorQueryKey() }),
      cliente.invalidateQueries({ queryKey: getObtenerResumenReceptorQueryKey() }),
      cliente.invalidateQueries({ queryKey: getListarLotesCercanosQueryKey() }),
    ]);
  };

  const confirmarEntrega = () => {
    if (!id) return;
    setErrorAccion('');
    confirmar.mutate({ id }, {
      onSuccess: invalidarDatos,
      onError: (error) => setErrorAccion(obtenerMensajeError(error, 'No se pudo confirmar la entrega.')),
    });
  };
  const confirmarRecepcion = () => {
    if (!id) return;
    setErrorAccion('');
    recibir.mutate({ id }, {
      onSuccess: invalidarDatos,
      onError: (error) => setErrorAccion(obtenerMensajeError(error, 'No se pudo confirmar la recepción.')),
    });
  };
  const cancelarSolicitud = () => {
    if (!id) return;
    setErrorAccion('');
    cancelar.mutate({ id }, {
      onSuccess: async () => {
        setMostrarConfirmacionCancelar(false);
        await invalidarDatos();
      },
      onError: (error) => {
        setMostrarConfirmacionCancelar(false);
        setErrorAccion(obtenerMensajeError(error, 'No se pudo cancelar la solicitud.'));
      },
    });
  };
  const llamar = () => {
    if (donacion?.contraparte_telefono) void Linking.openURL(`tel:${donacion.contraparte_telefono}`);
  };

  return (
    <ContenedorPantalla>
      <ScrollView contentContainerStyle={styles.contenido}>
        <View style={styles.encabezado}>
          <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={() => router.back()} style={[styles.volver, { backgroundColor: colores.card, borderColor: colores.border }]}><Feather name="arrow-left" size={20} color={colores.foreground} /></Pressable>
          <Text style={[styles.titulo, { color: colores.foreground }]}>Detalle de donación</Text>
        </View>
        {query.isLoading ? <IndicadorCarga texto="Cargando donación…" /> : query.isError ? <MensajeError texto="No pudimos cargar esta donación." alReintentar={() => void query.refetch()} /> : donacion ? (
          esDonador ? (
            <Contenido donacion={donacion} llamar={llamar} confirmar={confirmarEntrega} enviando={confirmar.isPending} error={errorAccion} />
          ) : (
            <ContenidoReceptor
              donacion={donacion}
              llamar={llamar}
              confirmar={confirmarRecepcion}
              confirmarCancelacion={cancelarSolicitud}
              mostrarDialogoCancelar={mostrarConfirmacionCancelar}
              cambiarDialogoCancelar={setMostrarConfirmacionCancelar}
              enviando={recibir.isPending}
              cancelando={cancelar.isPending}
              error={errorAccion}
            />
          )
        ) : (
          <Tarjeta style={styles.noEncontrada}><Feather name="archive" size={24} color={colores.mutedForeground} /><Text style={[styles.texto, { color: colores.mutedForeground }]}>No encontramos esta donación. Vuelve a la lista para actualizarla.</Text><Pressable accessibilityRole="button" onPress={() => void query.refetch()}><Text style={[styles.link, { color: colores.primary }]}>Actualizar</Text></Pressable></Tarjeta>
        )}
      </ScrollView>
    </ContenedorPantalla>
  );
}

function ContenidoReceptor({
  donacion,
  llamar,
  confirmar,
  confirmarCancelacion,
  mostrarDialogoCancelar,
  cambiarDialogoCancelar,
  enviando,
  cancelando,
  error,
}: {
  donacion: Donacion;
  llamar: () => void;
  confirmar: () => void;
  confirmarCancelacion: () => void;
  mostrarDialogoCancelar: boolean;
  cambiarDialogoCancelar: (visible: boolean) => void;
  enviando: boolean;
  cancelando: boolean;
  error: string;
}) {
  const colores = useColors();
  const estado =
    donacion.estado === 'asignada' ? 'Asignada' :
      donacion.estado === 'recolectada' ? 'Recolectada' :
        donacion.estado === 'entregada' ? 'Entregada' : 'Cancelada';
  const pasos = [
    { titulo: 'Asignada', fecha: donacion.fecha_asignacion, icono: 'package' as const, hecho: true },
    { titulo: 'Recolectada', fecha: donacion.fecha_recoleccion, icono: 'truck' as const, hecho: Boolean(donacion.fecha_recoleccion) },
    { titulo: 'Entregada', fecha: donacion.fecha_entrega, icono: 'check-circle' as const, hecho: Boolean(donacion.fecha_entrega) },
  ];
  const puedeConfirmarRecepcion = donacion.estado === 'asignada' || donacion.estado === 'recolectada';

  return (
    <View style={styles.detalle}>
      <Tarjeta style={styles.producto}>
        <View style={[styles.icono, { backgroundColor: colores.secondary }]}>
          <Feather name="package" size={22} color={colores.primary} />
        </View>
        <View style={styles.productoTexto}>
          <Text style={[styles.productoNombre, { color: colores.foreground }]}>{donacion.producto}</Text>
          <Text style={[styles.texto, { color: colores.mutedForeground }]}>
            {donacion.cantidad_asignada} {donacion.unidad_medida}
          </Text>
        </View>
        <View style={[styles.estadoBadge, { backgroundColor: donacion.estado === 'entregada' ? colores.secondary : colores.accent }]}>
          <Text style={[styles.estadoBadgeTexto, { color: donacion.estado === 'entregada' ? colores.primary : colores.accentForeground }]}>
            {estado}
          </Text>
        </View>
      </Tarjeta>
      <Tarjeta style={styles.organizacion}>
        <Text style={[styles.seccionTitulo, { color: colores.foreground }]}>Organización donadora</Text>
        <Text style={[styles.nombre, { color: colores.foreground }]}>{donacion.contraparte_nombre}</Text>
        <View style={styles.contacto}>
          <Feather name="map-pin" size={17} color={colores.primary} />
          <Text style={[styles.contactoTexto, { color: colores.mutedForeground }]}>{donacion.contraparte_direccion}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Llamar al ${donacion.contraparte_telefono}`}
          onPress={llamar}
          style={[styles.telefono, { backgroundColor: colores.secondary }]}
          testID="llamar-donador"
        >
          <Feather name="phone" size={17} color={colores.primary} />
          <Text style={[styles.telefonoTexto, { color: colores.primary }]}>{donacion.contraparte_telefono}</Text>
          <Text style={[styles.llamarTexto, { color: colores.primary }]}>Llamar</Text>
        </Pressable>
      </Tarjeta>
      <Tarjeta style={styles.seguimiento}>
        <Text style={[styles.seccionTitulo, { color: colores.foreground }]}>Progreso de la donación</Text>
        {pasos.map((paso, indice) => (
          <View key={paso.titulo} style={styles.pasoFila}>
            <View style={styles.pasoIconoColumna}>
              <View style={[styles.pasoIcono, { backgroundColor: paso.hecho ? colores.primary : colores.muted }]}>
                <Feather name={paso.icono} size={15} color={paso.hecho ? colores.primaryForeground : colores.mutedForeground} />
              </View>
              {indice < pasos.length - 1 ? (
                <View style={[styles.pasoLinea, { backgroundColor: paso.hecho && pasos[indice + 1].hecho ? colores.primary : colores.border }]} />
              ) : null}
            </View>
            <View style={styles.pasoDetalle}>
              <Text style={[styles.pasoTitulo, { color: paso.hecho ? colores.foreground : colores.mutedForeground }]}>{paso.titulo}</Text>
              <Text style={[styles.textoMini, { color: colores.mutedForeground }]}>{fechaTexto(paso.fecha)}</Text>
            </View>
          </View>
        ))}
      </Tarjeta>
      <Tarjeta style={styles.caducidad}>
        <Text style={[styles.etiqueta, { color: colores.mutedForeground }]}>Caducidad del alimento</Text>
        <Text style={[styles.fecha, { color: colores.foreground }]}>{fechaTexto(donacion.fecha_caducidad)}</Text>
      </Tarjeta>
      {error ? <MensajeError texto={error} /> : null}
      {puedeConfirmarRecepcion ? (
        <>
          <Boton
            titulo="Confirmar recepción"
            icono="check"
            onPress={confirmar}
            cargando={enviando}
            testID="confirmar-recepcion"
          />
          {donacion.estado === 'asignada' ? (
            <Boton
              titulo="Cancelar solicitud"
              variante="peligro"
              icono="x"
              onPress={() => cambiarDialogoCancelar(true)}
              testID="cancelar-solicitud"
            />
          ) : null}
        </>
      ) : null}
      <DialogoConfirmacion
        visible={mostrarDialogoCancelar}
        titulo="¿Cancelar esta solicitud?"
        mensaje="El lote volverá a estar disponible para otras organizaciones."
        textoConfirmar="Cancelar solicitud"
        peligro
        cargando={cancelando}
        onCancelar={() => cambiarDialogoCancelar(false)}
        onConfirmar={confirmarCancelacion}
      />
    </View>
  );
}

function Contenido({ donacion, llamar, confirmar, enviando, error }: { donacion: Donacion; llamar: () => void; confirmar: () => void; enviando: boolean; error: string }) {
  const colores = useColors();
  const estado = donacion.estado === 'asignada' ? 'Asignada' : donacion.estado === 'recolectada' ? 'Recolectada' : donacion.estado === 'entregada' ? 'Entregada' : 'Cancelada';
  const pasos = [
    { titulo: 'Asignada', fecha: donacion.fecha_asignacion, icono: 'package' as const, hecho: true },
    { titulo: 'Recolectada', fecha: donacion.fecha_recoleccion, icono: 'truck' as const, hecho: Boolean(donacion.fecha_recoleccion) },
    { titulo: 'Entregada', fecha: donacion.fecha_entrega, icono: 'check-circle' as const, hecho: Boolean(donacion.fecha_entrega) },
  ];
  return (
    <View style={styles.detalle}>
      <Tarjeta style={styles.producto}>
        <View style={[styles.icono, { backgroundColor: colores.secondary }]}><Feather name="package" size={22} color={colores.primary} /></View>
        <View style={styles.productoTexto}>
          <Text style={[styles.productoNombre, { color: colores.foreground }]}>{donacion.producto}</Text>
          <Text style={[styles.texto, { color: colores.mutedForeground }]}>{donacion.cantidad_asignada} {donacion.unidad_medida}</Text>
        </View>
        <View style={[styles.estadoBadge, { backgroundColor: donacion.estado === 'entregada' ? colores.secondary : colores.accent }]}>
          <Text style={[styles.estadoBadgeTexto, { color: donacion.estado === 'entregada' ? colores.primary : colores.accentForeground }]}>{estado}</Text>
        </View>
      </Tarjeta>
      <Tarjeta style={styles.organizacion}>
        <Text style={[styles.seccionTitulo, { color: colores.foreground }]}>Organización receptora</Text>
        <Text style={[styles.nombre, { color: colores.foreground }]}>{donacion.contraparte_nombre}</Text>
        <View style={styles.contacto}>
          <Feather name="map-pin" size={17} color={colores.primary} />
          <Text style={[styles.contactoTexto, { color: colores.mutedForeground }]}>{donacion.contraparte_direccion}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Llamar al ${donacion.contraparte_telefono}`} onPress={llamar} style={[styles.telefono, { backgroundColor: colores.secondary }]}>
          <Feather name="phone" size={17} color={colores.primary} />
          <Text style={[styles.telefonoTexto, { color: colores.primary }]}>{donacion.contraparte_telefono}</Text>
          <Text style={[styles.llamarTexto, { color: colores.primary }]}>Llamar</Text>
        </Pressable>
      </Tarjeta>
      <Tarjeta style={styles.seguimiento}>
        <Text style={[styles.seccionTitulo, { color: colores.foreground }]}>Progreso de entrega</Text>
        {pasos.map((paso, indice) => (
          <View key={paso.titulo} style={styles.pasoFila}>
            <View style={styles.pasoIconoColumna}>
              <View style={[styles.pasoIcono, { backgroundColor: paso.hecho ? colores.primary : colores.muted }]}><Feather name={paso.icono} size={15} color={paso.hecho ? colores.primaryForeground : colores.mutedForeground} /></View>
              {indice < pasos.length - 1 ? <View style={[styles.pasoLinea, { backgroundColor: paso.hecho && pasos[indice + 1].hecho ? colores.primary : colores.border }]} /> : null}
            </View>
            <View style={styles.pasoDetalle}>
              <Text style={[styles.pasoTitulo, { color: paso.hecho ? colores.foreground : colores.mutedForeground }]}>{paso.titulo}</Text>
              <Text style={[styles.textoMini, { color: colores.mutedForeground }]}>{fechaTexto(paso.fecha)}</Text>
            </View>
          </View>
        ))}
      </Tarjeta>
      <Tarjeta style={styles.caducidad}>
        <Text style={[styles.etiqueta, { color: colores.mutedForeground }]}>Caducidad del alimento</Text>
        <Text style={[styles.fecha, { color: colores.foreground }]}>{fechaTexto(donacion.fecha_caducidad)}</Text>
      </Tarjeta>
      {error ? <MensajeError texto={error} alReintentar={confirmar} /> : null}
      {donacion.estado === 'asignada' ? <Boton titulo="Confirmar entrega" icono="check" onPress={confirmar} cargando={enviando} testID="confirmar-entrega" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 22, paddingBottom: 44, gap: 20 },
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  volver: { width: 43, height: 43, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontSize: 21, fontFamily: 'Inter_700Bold' },
  detalle: { gap: 13 },
  producto: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 14 },
  icono: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  productoTexto: { flex: 1, gap: 4 },
  productoNombre: { fontSize: 17, fontFamily: 'Inter_700Bold' },
  texto: { fontSize: 14, lineHeight: 20, fontFamily: 'Inter_400Regular' },
  estadoBadge: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 20 },
  estadoBadgeTexto: { fontSize: 11, fontFamily: 'Inter_700Bold' },
  organizacion: { gap: 13 },
  seccionTitulo: { fontSize: 16, fontFamily: 'Inter_700Bold' },
  nombre: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  contacto: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  contactoTexto: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: 'Inter_400Regular' },
  telefono: { minHeight: 49, borderRadius: 14, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 9 },
  telefonoTexto: { flex: 1, fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  llamarTexto: { fontSize: 13, fontFamily: 'Inter_700Bold' },
  seguimiento: { gap: 17 },
  pasoFila: { minHeight: 53, flexDirection: 'row', gap: 12 },
  pasoIconoColumna: { width: 32, alignItems: 'center' },
  pasoIcono: { width: 30, height: 30, borderRadius: 11, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  pasoLinea: { width: 2, flex: 1, marginVertical: 3 },
  pasoDetalle: { flex: 1, gap: 4, paddingTop: 2 },
  pasoTitulo: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  textoMini: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  caducidad: { gap: 6 },
  etiqueta: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  fecha: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  noEncontrada: { alignItems: 'center', gap: 12, padding: 24 },
  link: { fontSize: 14, fontFamily: 'Inter_700Bold' },
});
