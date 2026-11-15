import React, { useState } from 'react';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Feather } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Boton } from '@/components/Boton';
import { CampoTexto } from '@/components/CampoTexto';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { DialogoConfirmacion } from '@/components/DialogoConfirmacion';
import { MensajeError } from '@/components/Indicadores';
import { Tarjeta } from '@/components/Tarjeta';
import { useColors } from '@/hooks/useColors';
import { obtenerMensajeError } from '@/services/api';
import {
  getListarCategoriasQueryKey,
  getListarNecesidadesQueryKey,
  getObtenerResumenReceptorQueryKey,
  useCancelarNecesidad,
  useCrearNecesidad,
  useListarCategorias,
  useListarNecesidades,
} from '@workspace/api-client-react';
import type { Necesidad } from '@workspace/api-client-react';

function fechaLocal(fecha: Date) {
  const year = fecha.getFullYear();
  const month = String(fecha.getMonth() + 1).padStart(2, '0');
  const day = String(fecha.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function fechaLegible(valor: string) {
  return new Date(`${valor.slice(0, 10)}T12:00:00`).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function Necesidades() {
  const colores = useColors();
  const cliente = useQueryClient();
  const necesidadesQuery = useListarNecesidades({
    query: { queryKey: getListarNecesidadesQueryKey() },
  });
  const categoriasQuery = useListarCategorias({
    query: { queryKey: getListarCategoriasQueryKey(), staleTime: 300_000 },
  });
  const crear = useCrearNecesidad();
  const cancelar = useCancelarNecesidad();
  const [formularioVisible, setFormularioVisible] = useState(false);
  const [categoriaId, setCategoriaId] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [vigencia, setVigencia] = useState(() => {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() + 7);
    return fecha;
  });
  const [mostrarCalendario, setMostrarCalendario] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState('');
  const [errorAccion, setErrorAccion] = useState('');
  const [mensajeExito, setMensajeExito] = useState('');
  const [pendienteCancelar, setPendienteCancelar] = useState<Necesidad | null>(null);
  const necesidades = necesidadesQuery.data?.datos ?? [];
  const activas = necesidades.filter((necesidad) => necesidad.activa);
  const inactivas = necesidades.filter((necesidad) => !necesidad.activa);
  const cantidadNumerica = Number(cantidad.replace(',', '.'));

  const limpiarFormulario = () => {
    setCategoriaId('');
    setCantidad('');
    const fecha = new Date();
    fecha.setDate(fecha.getDate() + 7);
    setVigencia(fecha);
    setErrorFormulario('');
  };

  const invalidarNecesidades = async () => {
    await Promise.all([
      cliente.invalidateQueries({ queryKey: getListarNecesidadesQueryKey() }),
      cliente.invalidateQueries({ queryKey: getObtenerResumenReceptorQueryKey() }),
    ]);
  };

  const crearNecesidad = () => {
    setErrorFormulario('');
    setErrorAccion('');
    if (!categoriaId) {
      setErrorFormulario('Selecciona una categoría de alimento.');
      return;
    }
    if (!Number.isFinite(cantidadNumerica) || cantidadNumerica <= 0) {
      setErrorFormulario('Indica una cantidad mayor que cero.');
      return;
    }
    if (fechaLocal(vigencia) < fechaLocal(new Date())) {
      setErrorFormulario('La fecha límite no puede estar en el pasado.');
      return;
    }
    crear.mutate(
      {
        data: {
          categoria_id: categoriaId,
          cantidad_requerida: cantidadNumerica,
          vigencia: fechaLocal(vigencia),
        },
      },
      {
        onSuccess: async () => {
          await invalidarNecesidades();
          setFormularioVisible(false);
          limpiarFormulario();
          setMensajeExito('Tu necesidad quedó registrada.');
        },
        onError: (error) => setErrorAccion(obtenerMensajeError(error, 'No se pudo registrar la necesidad.')),
      },
    );
  };

  const cancelarNecesidad = () => {
    if (!pendienteCancelar) return;
    setErrorAccion('');
    cancelar.mutate(
      { id: pendienteCancelar.id },
      {
        onSuccess: async () => {
          await invalidarNecesidades();
          setPendienteCancelar(null);
          setMensajeExito('La necesidad se canceló.');
        },
        onError: (error) => {
          setPendienteCancelar(null);
          setErrorAccion(obtenerMensajeError(error, 'No se pudo cancelar la necesidad.'));
        },
      },
    );
  };

  const cambiarFecha = (_evento: DateTimePickerEvent, fecha?: Date) => {
    setMostrarCalendario(false);
    if (fecha && fechaLocal(fecha) >= fechaLocal(new Date())) setVigencia(fecha);
  };

  return (
    <ContenedorPantalla>
      <ScrollView
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={necesidadesQuery.isRefetching}
            onRefresh={() => void necesidadesQuery.refetch()}
            tintColor={colores.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.encabezado}>
          <Text style={[styles.eyebrow, { color: colores.primary }]}>TU ORGANIZACIÓN</Text>
          <Text style={[styles.titulo, { color: colores.foreground }]}>Mis necesidades</Text>
          <Text style={[styles.subtitulo, { color: colores.mutedForeground }]}>
            Publica lo que tu comunidad necesita y por cuánto tiempo.
          </Text>
        </View>

        {mensajeExito ? (
          <View style={[styles.exito, { backgroundColor: colores.secondary }]}>
            <Feather name="check-circle" size={18} color={colores.primary} />
            <Text style={[styles.exitoTexto, { color: colores.secondaryForeground }]}>{mensajeExito}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Cerrar aviso" onPress={() => setMensajeExito('')}>
              <Feather name="x" size={18} color={colores.secondaryForeground} />
            </Pressable>
          </View>
        ) : null}

        {!formularioVisible ? (
          <Boton
            titulo="+ Nueva necesidad"
            icono="plus"
            onPress={() => {
              setErrorAccion('');
              setFormularioVisible(true);
            }}
            testID="nueva-necesidad"
          />
        ) : (
          <Tarjeta style={styles.formulario}>
            <View style={styles.formularioTitulo}>
              <Text style={[styles.tituloTarjeta, { color: colores.foreground }]}>Nueva necesidad</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar formulario"
                onPress={() => {
                  setFormularioVisible(false);
                  limpiarFormulario();
                }}
              >
                <Feather name="x" size={21} color={colores.mutedForeground} />
              </Pressable>
            </View>
            <Text style={[styles.etiqueta, { color: colores.foreground }]}>Categoría de alimento</Text>
            {categoriasQuery.isLoading ? (
              <View style={[styles.skeleton, { backgroundColor: colores.muted }]} />
            ) : categoriasQuery.isError ? (
              <MensajeError texto="No pudimos cargar las categorías." alReintentar={() => void categoriasQuery.refetch()} />
            ) : (
              <View style={styles.categorias}>
                {categoriasQuery.data?.datos.map((categoria) => {
                  const activa = categoriaId === categoria.id;
                  return (
                    <Pressable
                      key={categoria.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: activa }}
                      onPress={() => setCategoriaId(categoria.id)}
                      style={[
                        styles.categoria,
                        {
                          backgroundColor: activa ? colores.primary : colores.card,
                          borderColor: activa ? colores.primary : colores.border,
                        },
                      ]}
                      testID={`categoria-${categoria.id}`}
                    >
                      <Text style={[styles.categoriaTexto, { color: activa ? colores.primaryForeground : colores.foreground }]}>
                        {categoria.nombre}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
            <CampoTexto
              etiqueta="Cantidad requerida"
              valor={cantidad}
              alCambiar={setCantidad}
              marcador="Ej. 20"
              teclado="decimal-pad"
              testID="cantidad-necesidad"
            />
            <View style={styles.fechaGrupo}>
              <Text style={[styles.etiqueta, { color: colores.foreground }]}>Vigente hasta</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setMostrarCalendario(true)}
                style={[styles.fechaBoton, { backgroundColor: colores.card, borderColor: colores.border }]}
                testID="fecha-vigencia"
              >
                <View style={styles.fechaInfo}>
                  <Feather name="calendar" size={18} color={colores.primary} />
                  <Text style={[styles.fechaTexto, { color: colores.foreground }]}>{fechaLegible(fechaLocal(vigencia))}</Text>
                </View>
                <Feather name="chevron-down" size={18} color={colores.mutedForeground} />
              </Pressable>
              {mostrarCalendario ? (
                <DateTimePicker
                  value={vigencia}
                  mode="date"
                  display="default"
                  minimumDate={new Date()}
                  onChange={cambiarFecha}
                />
              ) : null}
            </View>
            {errorFormulario ? (
              <Text accessibilityRole="alert" style={[styles.errorTexto, { color: colores.destructive }]}>
                {errorFormulario}
              </Text>
            ) : null}
            {errorAccion ? <MensajeError texto={errorAccion} /> : null}
            <View style={styles.accionesFormulario}>
              <Boton
                titulo="Volver"
                variante="secundario"
                onPress={() => {
                  setFormularioVisible(false);
                  limpiarFormulario();
                }}
              />
              <View style={styles.botonPublicar}>
                <Boton titulo="Guardar" icono="check" onPress={crearNecesidad} cargando={crear.isPending} testID="guardar-necesidad" />
              </View>
            </View>
          </Tarjeta>
        )}

        {errorAccion && !formularioVisible ? <MensajeError texto={errorAccion} /> : null}
        {necesidadesQuery.isLoading ? (
          <View style={styles.listaCarga}>
            {[0, 1].map((item) => <View key={item} style={[styles.skeleton, styles.skeletonNecesidad, { backgroundColor: colores.muted }]} />)}
          </View>
        ) : necesidadesQuery.isError ? (
          <MensajeError texto="No pudimos cargar tus necesidades." alReintentar={() => void necesidadesQuery.refetch()} />
        ) : necesidades.length === 0 ? (
          <Tarjeta style={styles.vacio}>
            <View style={[styles.iconoVacio, { backgroundColor: colores.secondary }]}>
              <Feather name="clipboard" size={22} color={colores.primary} />
            </View>
            <Text style={[styles.tituloTarjeta, { color: colores.foreground }]}>Aún no has publicado necesidades</Text>
            <Text style={[styles.subtitulo, { color: colores.mutedForeground }]}>
              Registra una categoría y cantidad para que los donadores sepan cómo apoyar.
            </Text>
          </Tarjeta>
        ) : (
          <View style={styles.lista}>
            {[...activas, ...inactivas].map((necesidad) => (
              <Tarjeta
                key={necesidad.id}
                style={[styles.necesidad, !necesidad.activa && styles.inactiva]}
                testID={`necesidad-${necesidad.id}`}
              >
                <View style={styles.necesidadCabecera}>
                  <View style={[styles.iconoNecesidad, { backgroundColor: necesidad.activa ? colores.secondary : colores.muted }]}>
                    <Feather name="clipboard" size={18} color={necesidad.activa ? colores.primary : colores.mutedForeground} />
                  </View>
                  <View style={styles.necesidadTexto}>
                    <Text style={[styles.tituloTarjeta, { color: colores.foreground }]}>{necesidad.categoria}</Text>
                    <Text style={[styles.subtituloMini, { color: colores.mutedForeground }]}>
                      {necesidad.activa ? 'Activa' : 'Inactiva'}
                    </Text>
                  </View>
                  {necesidad.activa ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Cancelar necesidad de ${necesidad.categoria}`}
                      onPress={() => setPendienteCancelar(necesidad)}
                      style={[styles.botonCancelar, { borderColor: colores.border }]}
                      testID={`cancelar-necesidad-${necesidad.id}`}
                    >
                      <Feather name="x" size={16} color={colores.destructive} />
                      <Text style={[styles.cancelarTexto, { color: colores.destructive }]}>Cancelar</Text>
                    </Pressable>
                  ) : null}
                </View>
                <View style={[styles.detalles, { borderTopColor: colores.border }]}>
                  <DatoNecesidad etiqueta="Cantidad requerida" valor={`${necesidad.cantidad_requerida}`} />
                  <DatoNecesidad etiqueta="Vigencia" valor={fechaLegible(necesidad.vigencia)} />
                </View>
              </Tarjeta>
            ))}
          </View>
        )}
      </ScrollView>
      <DialogoConfirmacion
        visible={Boolean(pendienteCancelar)}
        titulo="¿Cancelar esta necesidad?"
        mensaje={pendienteCancelar ? `${pendienteCancelar.categoria} · ${pendienteCancelar.cantidad_requerida}. La necesidad quedará inactiva y no se podrá editar.` : ''}
        textoConfirmar="Cancelar necesidad"
        peligro
        cargando={cancelar.isPending}
        onCancelar={() => setPendienteCancelar(null)}
        onConfirmar={cancelarNecesidad}
      />
    </ContenedorPantalla>
  );
}

function DatoNecesidad({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  const colores = useColors();
  return (
    <View style={styles.dato}>
      <Text style={[styles.subtituloMini, { color: colores.mutedForeground }]}>{etiqueta}</Text>
      <Text style={[styles.datoValor, { color: colores.foreground }]}>{valor}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 22, paddingBottom: 120, gap: 17 },
  encabezado: { gap: 7 },
  eyebrow: { fontSize: 11, letterSpacing: 1, fontFamily: 'Inter_700Bold' },
  titulo: { fontSize: 29, fontFamily: 'Inter_700Bold' },
  subtitulo: { fontSize: 14, lineHeight: 21, fontFamily: 'Inter_400Regular' },
  exito: { flexDirection: 'row', alignItems: 'center', gap: 9, padding: 13, borderRadius: 14 },
  exitoTexto: { flex: 1, fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  formulario: { gap: 13, padding: 16 },
  formularioTitulo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tituloTarjeta: { fontSize: 16, fontFamily: 'Inter_700Bold' },
  etiqueta: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  categorias: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoria: { minHeight: 39, borderWidth: 1, borderRadius: 20, paddingHorizontal: 13, alignItems: 'center', justifyContent: 'center' },
  categoriaTexto: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  fechaGrupo: { gap: 8 },
  fechaBoton: { minHeight: 52, borderWidth: 1, borderRadius: 14, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  fechaInfo: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  fechaTexto: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  errorTexto: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  accionesFormulario: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  botonPublicar: { flex: 1 },
  listaCarga: { gap: 11 },
  skeleton: { height: 56, borderRadius: 14 },
  skeletonNecesidad: { height: 132, borderRadius: 18 },
  lista: { gap: 11 },
  necesidad: { gap: 13, padding: 15 },
  inactiva: { opacity: 0.55 },
  necesidadCabecera: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconoNecesidad: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  necesidadTexto: { flex: 1, gap: 3 },
  subtituloMini: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  botonCancelar: { minHeight: 35, borderWidth: 1, borderRadius: 18, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', gap: 4 },
  cancelarTexto: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  detalles: { borderTopWidth: 1, paddingTop: 11, flexDirection: 'row', gap: 16 },
  dato: { flex: 1, gap: 4 },
  datoValor: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  vacio: { alignItems: 'center', gap: 10, paddingVertical: 28 },
  iconoVacio: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
