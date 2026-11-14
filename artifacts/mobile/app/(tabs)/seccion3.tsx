import React, { useMemo, useState } from 'react';
import { Feather } from '@expo/vector-icons';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useQueryClient } from '@tanstack/react-query';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Boton } from '@/components/Boton';
import { CampoTexto } from '@/components/CampoTexto';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { MensajeError } from '@/components/Indicadores';
import { PantallaMarcador } from '@/components/PantallaMarcador';
import { Semaforo } from '@/components/Semaforo';
import { Tarjeta } from '@/components/Tarjeta';
import { useSesion } from '@/context/SessionContext';
import { useColors } from '@/hooks/useColors';
import { obtenerMensajeError } from '@/services/api';
import { getListarLotesQueryKey, getListarProductosQueryKey, getObtenerResumenDonadorQueryKey, useCrearLote, useListarProductos } from '@workspace/api-client-react';
import type { ProductoCatalogo } from '@workspace/api-client-react';

function fechaLocal(fecha: Date) {
  const year = fecha.getFullYear();
  const month = String(fecha.getMonth() + 1).padStart(2, '0');
  const day = String(fecha.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
function fechaLegible(valor: Date) {
  return valor.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function TerceraSeccion() {
  const colores = useColors();
  const { sesion } = useSesion();
  const donador = sesion?.usuario.rol === 'donador';
  const [busqueda, setBusqueda] = useState('');
  const [producto, setProducto] = useState<ProductoCatalogo | null>(null);
  const [cantidad, setCantidad] = useState('');
  const [caducidad, setCaducidad] = useState(() => {
    const manana = new Date();
    manana.setDate(manana.getDate() + 1);
    return manana;
  });
  const [mostrarCalendario, setMostrarCalendario] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState('');
  const [errorSolicitud, setErrorSolicitud] = useState('');
  const cliente = useQueryClient();
  const productos = useListarProductos(
    { buscar: busqueda.trim() || undefined },
    { query: { enabled: donador, queryKey: getListarProductosQueryKey({ buscar: busqueda.trim() || undefined }) } },
  );
  const crear = useCrearLote();
  const resultado = crear.data?.datos;
  const cantidadNumerica = useMemo(() => Number(cantidad.replace(',', '.')), [cantidad]);

  const enviar = () => {
    setErrorFormulario('');
    setErrorSolicitud('');
    if (!producto) {
      setErrorFormulario('Selecciona un alimento del catálogo.');
      return;
    }
    if (!Number.isFinite(cantidadNumerica) || cantidadNumerica <= 0) {
      setErrorFormulario('Indica una cantidad mayor que cero.');
      return;
    }
    if (fechaLocal(caducidad) < fechaLocal(new Date())) {
      setErrorFormulario('La fecha de caducidad no puede estar en el pasado.');
      return;
    }
    crear.mutate({ data: { producto_id: producto.id, cantidad: cantidadNumerica, fecha_caducidad: fechaLocal(caducidad) } }, {
      onSuccess: async () => {
        await Promise.all([
          cliente.invalidateQueries({ queryKey: getListarLotesQueryKey() }),
          cliente.invalidateQueries({ queryKey: getObtenerResumenDonadorQueryKey() }),
        ]);
      },
      onError: (error) => setErrorSolicitud(obtenerMensajeError(error, 'No se pudo publicar el lote.')),
    });
  };
  const cambiarFecha = (_evento: DateTimePickerEvent, fecha?: Date) => {
    setMostrarCalendario(false);
    if (fecha && fechaLocal(fecha) >= fechaLocal(new Date())) setCaducidad(fecha);
  };

  if (!donador) {
    return <PantallaMarcador titulo="Necesidades" fase="Fase 6" detalle="Aquí podrás registrar las necesidades de tu organización." icono="clipboard" />;
  }

  return (
    <ContenedorPantalla>
      <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.encabezado}>
          <Text style={[styles.eyebrow, { color: colores.primary }]}>PUBLICACIÓN RÁPIDA</Text>
          <Text style={[styles.titulo, { color: colores.foreground }]}>Comparte alimentos</Text>
          <Text style={[styles.texto, { color: colores.mutedForeground }]}>Cuéntanos qué alimento seguro tienes disponible.</Text>
        </View>

        {resultado ? (
          <Tarjeta style={styles.exito}>
            <View style={[styles.exitoIcono, { backgroundColor: colores.secondary }]}><Feather name="check" size={22} color={colores.primary} /></View>
            <Text style={[styles.tituloTarjeta, { color: colores.foreground }]}>Lote publicado</Text>
            <Text style={[styles.texto, { color: colores.mutedForeground }]}>{resultado.cantidad} {resultado.unidad_medida} de {resultado.producto}</Text>
            <Semaforo estado={resultado.semaforo === 'normal' ? 'verde' : resultado.semaforo === 'proximo' ? 'amarillo' : 'rojo'} texto={resultado.semaforo === 'critico' ? 'Atención crítica' : resultado.semaforo === 'proximo' ? 'Próximo a vencer' : resultado.semaforo === 'vencido' ? 'Vencido' : 'En buen estado'} />
            <Boton titulo="Publicar otro lote" icono="plus" onPress={() => { crear.reset(); setProducto(null); setCantidad(''); setErrorFormulario(''); }} variante="secundario" />
          </Tarjeta>
        ) : (
          <>
            <View style={styles.grupo}>
              <Text style={[styles.etiqueta, { color: colores.foreground }]}>1. Busca un alimento</Text>
              <CampoTexto etiqueta="Producto" valor={busqueda} alCambiar={(texto) => { setBusqueda(texto); setProducto(null); }} marcador="Ej. jitomate, arroz…" testID="buscar-producto" />
            </View>
            {producto ? (
              <Tarjeta style={styles.productoElegido}>
                <View style={[styles.productoIcono, { backgroundColor: colores.secondary }]}><Feather name="package" size={19} color={colores.primary} /></View>
                <View style={styles.productoInfo}>
                  <Text style={[styles.tituloTarjeta, { color: colores.foreground }]}>{producto.nombre}</Text>
                  <Text style={[styles.texto, { color: colores.mutedForeground }]}>{producto.categoria} · Se mide en {producto.unidad_medida}</Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Cambiar producto" onPress={() => setProducto(null)}><Feather name="edit-2" size={18} color={colores.primary} /></Pressable>
              </Tarjeta>
            ) : (
              <View style={styles.resultados}>
                {productos.isLoading ? <View style={[styles.skeleton, { backgroundColor: colores.muted }]} /> : null}
                {productos.isError ? <MensajeError texto="No pudimos buscar productos." alReintentar={() => void productos.refetch()} /> : null}
                {!productos.isLoading && !productos.isError && productos.data?.datos.length === 0 ? (
                  <Text style={[styles.texto, { color: colores.mutedForeground }]}>{busqueda ? 'No encontramos coincidencias. Prueba con otro nombre.' : 'Escribe para buscar en el catálogo.'}</Text>
                ) : null}
                {productos.data?.datos.slice(0, 7).map((item) => (
                  <Pressable key={item.id} accessibilityRole="button" onPress={() => { setProducto(item); setErrorFormulario(''); }} style={[styles.productoFila, { borderBottomColor: colores.border }]}>
                    <View style={[styles.productoIcono, { backgroundColor: colores.secondary }]}><Feather name="box" size={17} color={colores.primary} /></View>
                    <View style={styles.productoInfo}>
                      <Text style={[styles.nombreProducto, { color: colores.foreground }]}>{item.nombre}</Text>
                      <Text style={[styles.textoMini, { color: colores.mutedForeground }]}>{item.categoria} · {item.unidad_medida}</Text>
                    </View>
                    <Feather name="plus-circle" size={20} color={colores.primary} />
                  </Pressable>
                ))}
              </View>
            )}

            {producto ? (
              <View style={styles.formulario}>
                <Text style={[styles.etiqueta, { color: colores.foreground }]}>2. Cantidad y caducidad</Text>
                <CampoTexto etiqueta={`Cantidad (${producto.unidad_medida})`} valor={cantidad} alCambiar={setCantidad} marcador="Ej. 12" teclado="decimal-pad" testID="cantidad-lote" />
                <View style={styles.fechaGrupo}>
                  <Text style={[styles.etiqueta, { color: colores.foreground }]}>Fecha de caducidad</Text>
                  <Pressable accessibilityRole="button" onPress={() => setMostrarCalendario(true)} style={[styles.fechaBoton, { backgroundColor: colores.card, borderColor: colores.border }]}>
                    <View style={styles.fechaInfo}>
                      <Feather name="calendar" size={19} color={colores.primary} />
                      <Text style={[styles.fechaTexto, { color: colores.foreground }]}>{fechaLegible(caducidad)}</Text>
                    </View>
                    <Feather name="chevron-down" size={18} color={colores.mutedForeground} />
                  </Pressable>
                  {mostrarCalendario ? (
                    <DateTimePicker value={caducidad} mode="date" display="default" minimumDate={new Date()} onChange={cambiarFecha} />
                  ) : null}
                </View>
                {errorFormulario ? <Text accessibilityRole="alert" style={[styles.errorTexto, { color: colores.destructive }]}>{errorFormulario}</Text> : null}
                {errorSolicitud ? <MensajeError texto={errorSolicitud} alReintentar={enviar} /> : null}
                <Boton titulo="Publicar" icono="arrow-right" onPress={enviar} cargando={crear.isPending} testID="publicar-lote" />
                <Text style={[styles.ayuda, { color: colores.mutedForeground }]}>La fecha inicial es mañana; puedes cambiarla. Publica solo alimentos en condiciones seguras.</Text>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </ContenedorPantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 22, paddingBottom: 120, gap: 20 },
  encabezado: { gap: 7 },
  eyebrow: { fontSize: 11, letterSpacing: 1.1, fontFamily: 'Inter_700Bold' },
  titulo: { fontSize: 28, lineHeight: 34, fontFamily: 'Inter_700Bold' },
  texto: { fontSize: 14, lineHeight: 21, fontFamily: 'Inter_400Regular' },
  grupo: { gap: 9 },
  etiqueta: { fontSize: 15, fontFamily: 'Inter_700Bold' },
  resultados: { gap: 3 },
  productoFila: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 11, borderBottomWidth: 1 },
  productoIcono: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  productoInfo: { flex: 1, gap: 3 },
  nombreProducto: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  textoMini: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  productoElegido: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13 },
  tituloTarjeta: { fontSize: 17, fontFamily: 'Inter_700Bold' },
  formulario: { gap: 16, marginTop: 3 },
  fechaGrupo: { gap: 8 },
  fechaBoton: { minHeight: 56, borderWidth: 1, borderRadius: 14, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  fechaInfo: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  fechaTexto: { fontSize: 15, fontFamily: 'Inter_500Medium' },
  errorTexto: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  ayuda: { fontSize: 12, lineHeight: 18, textAlign: 'center', fontFamily: 'Inter_400Regular' },
  exito: { alignItems: 'flex-start', gap: 13, padding: 20 },
  exitoIcono: { width: 48, height: 48, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  skeleton: { height: 45, borderRadius: 12 },
  receptor: { flex: 1, padding: 28, alignItems: 'center', justifyContent: 'center', gap: 14 },
});
