import React, { useMemo, useState } from 'react';
import {
  Keyboard,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { router, type Href } from 'expo-router';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { Boton } from '@/components/Boton';
import { CampoTexto } from '@/components/CampoTexto';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { MapaUbicacion } from '@/components/MapaUbicacion';
import { MensajeError } from '@/components/Indicadores';
import { Tarjeta } from '@/components/Tarjeta';
import { useColors } from '@/hooks/useColors';
import { useSesion } from '@/context/SessionContext';
import { obtenerMensajeError } from '@/services/api';
import type { DatosRegistro } from '@workspace/api-client-react';

type Rol = 'donador' | 'receptor';
type TipoDonador =
  | 'supermercado'
  | 'restaurante'
  | 'central_abasto'
  | 'productor';
type TipoReceptor = 'banco_alimentos' | 'albergue' | 'comedor';
type Coordenadas = { latitud: number; longitud: number };

const OPCIONES_DONADOR: { valor: TipoDonador; titulo: string }[] = [
  { valor: 'supermercado', titulo: 'Supermercado' },
  { valor: 'restaurante', titulo: 'Restaurante' },
  { valor: 'central_abasto', titulo: 'Central de abasto' },
  { valor: 'productor', titulo: 'Productor' },
];
const OPCIONES_RECEPTOR: { valor: TipoReceptor; titulo: string }[] = [
  { valor: 'banco_alimentos', titulo: 'Banco de alimentos' },
  { valor: 'albergue', titulo: 'Albergue' },
  { valor: 'comedor', titulo: 'Comedor' },
];

export default function RegistroTresPasos() {
  const colores = useColors();
  const { registrarCuenta } = useSesion();
  const [paso, setPaso] = useState(1);
  const [rol, setRol] = useState<Rol>('donador');
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [tipo, setTipo] = useState<TipoDonador | TipoReceptor | null>(null);
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');
  const [capacidad, setCapacidad] = useState('');
  const [coordenadas, setCoordenadas] = useState<Coordenadas | null>(null);
  const [aceptaPrivacidad, setAceptaPrivacidad] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [cargandoUbicacion, setCargandoUbicacion] = useState(false);
  const [permisoBloqueado, setPermisoBloqueado] = useState(false);
  const [error, setError] = useState('');
  const opciones = useMemo(
    () => (rol === 'donador' ? OPCIONES_DONADOR : OPCIONES_RECEPTOR),
    [rol],
  );

  function cambiarPaso(siguiente: number) {
    void Haptics.selectionAsync();
    setError('');
    setPaso(siguiente);
  }

  function validarDatosDeAcceso(): boolean {
    if (nombre.trim().length < 2) {
      setError('Escribe el nombre de la persona responsable.');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
      setError('Escribe un correo electrónico válido.');
      return false;
    }
    if (contrasena.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return false;
    }
    return true;
  }

  async function usarUbicacionActual() {
    setError('');
    setCargandoUbicacion(true);
    try {
      let permiso = await Location.getForegroundPermissionsAsync();
      if (!permiso.granted) {
        permiso = await Location.requestForegroundPermissionsAsync();
      }
      if (!permiso.granted) {
        setPermisoBloqueado(!permiso.canAskAgain);
        setError(
          'Necesitamos tu ubicación para ubicar a la organización en el mapa.',
        );
        return;
      }
      setPermisoBloqueado(false);
      const ubicacion = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoordenadas({
        latitud: ubicacion.coords.latitude,
        longitud: ubicacion.coords.longitude,
      });
    } catch {
      setError('No se pudo obtener la ubicación. Inténtalo de nuevo.');
    } finally {
      setCargandoUbicacion(false);
    }
  }

  async function abrirAjustes() {
    try {
      await Linking.openSettings();
    } catch {
      setError('Abre los ajustes del dispositivo y permite el acceso a ubicación.');
    }
  }

  function validarOrganizacion(): boolean {
    if (!tipo) {
      setError('Selecciona el tipo de organización.');
      return false;
    }
    if (telefono.trim().length < 6) {
      setError('Escribe un teléfono válido.');
      return false;
    }
    if (direccion.trim().length < 4) {
      setError('Escribe la dirección de la organización.');
      return false;
    }
    if (rol === 'receptor' && (!Number.isInteger(Number(capacidad)) || Number(capacidad) < 1)) {
      setError('Indica una capacidad entera mayor que cero.');
      return false;
    }
    if (!coordenadas) {
      setError('Usa tu ubicación actual para mostrar el punto en el mapa.');
      return false;
    }
    if (!aceptaPrivacidad) {
      setError('Debes aceptar el aviso de privacidad para continuar.');
      return false;
    }
    return true;
  }

  async function crearCuenta() {
    Keyboard.dismiss();
    setError('');
    if (!validarOrganizacion() || !coordenadas || !tipo) return;

    const datosCompartidos = {
      nombre: nombre.trim(),
      correo: correo.trim(),
      contrasena,
      telefono: telefono.trim(),
      direccion: direccion.trim(),
      latitud: coordenadas.latitud,
      longitud: coordenadas.longitud,
    };
    let datos: DatosRegistro;
    if (rol === 'donador') {
      if (!(OPCIONES_DONADOR.some((opcion) => opcion.valor === tipo))) {
        setError('Selecciona un tipo de donador válido.');
        return;
      }
      datos = {
        ...datosCompartidos,
        rol: 'donador',
        tipo: tipo as TipoDonador,
      };
    } else {
      if (!(OPCIONES_RECEPTOR.some((opcion) => opcion.valor === tipo))) {
        setError('Selecciona un tipo de receptor válido.');
        return;
      }
      datos = {
        ...datosCompartidos,
        rol: 'receptor',
        tipo: tipo as TipoReceptor,
        capacidad: Number(capacidad),
      };
    }

    setCargando(true);
    try {
      await registrarCuenta(datos);
      router.replace('/(tabs)' as Href);
    } catch (fallo) {
      setError(obtenerMensajeError(fallo, 'No se pudo crear la cuenta.'));
    } finally {
      setCargando(false);
    }
  }

  return (
    <ContenedorPantalla>
      <KeyboardAwareScrollViewCompat
        bottomOffset={32}
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.encabezado}>
          <Pressable
            accessibilityLabel="Volver al inicio de sesión"
            accessibilityRole="button"
            onPress={() => router.back()}
            style={[styles.volver, { backgroundColor: colores.card }]}
          >
            <Feather name="arrow-left" size={20} color={colores.foreground} />
          </Pressable>
          <View style={styles.progreso}>
            {[1, 2, 3].map((numero) => (
              <View
                key={numero}
                style={[
                  styles.paso,
                  {
                    backgroundColor:
                      numero <= paso ? colores.primary : colores.border,
                  },
                ]}
              />
            ))}
          </View>
          <Text style={[styles.contador, { color: colores.mutedForeground }]}>
            Paso {paso} de 3
          </Text>
        </View>

        {paso === 1 ? (
          <View style={styles.seccion}>
            <Text style={[styles.titulo, { color: colores.foreground }]}>
              ¿Cómo participará tu organización?
            </Text>
            <Text style={[styles.subtitulo, { color: colores.mutedForeground }]}>
              Elige el rol para preparar tu cuenta.
            </Text>
            <Tarjeta
              seleccionada={rol === 'donador'}
              alPresionar={() => {
                setRol('donador');
                setTipo(null);
              }}
              etiquetaAccesible="Donador"
              testID="rol-donador"
            >
              <View style={styles.tarjetaRol}>
                <View style={[styles.iconoRol, { backgroundColor: colores.secondary }]}>
                  <Feather name="package" size={24} color={colores.primary} />
                </View>
                <View style={styles.rolTexto}>
                  <Text style={[styles.rolTitulo, { color: colores.foreground }]}>
                    Donador
                  </Text>
                  <Text style={[styles.rolDescripcion, { color: colores.mutedForeground }]}>
                    Ofrece alimentos de tu negocio.
                  </Text>
                </View>
                <Feather
                  name={rol === 'donador' ? 'check-circle' : 'circle'}
                  size={22}
                  color={rol === 'donador' ? colores.primary : colores.mutedForeground}
                />
              </View>
            </Tarjeta>
            <Tarjeta
              seleccionada={rol === 'receptor'}
              alPresionar={() => {
                setRol('receptor');
                setTipo(null);
              }}
              etiquetaAccesible="Receptor"
              testID="rol-receptor"
            >
              <View style={styles.tarjetaRol}>
                <View style={[styles.iconoRol, { backgroundColor: colores.accent }]}>
                  <Feather name="home" size={24} color={colores.accentForeground} />
                </View>
                <View style={styles.rolTexto}>
                  <Text style={[styles.rolTitulo, { color: colores.foreground }]}>
                    Receptor
                  </Text>
                  <Text style={[styles.rolDescripcion, { color: colores.mutedForeground }]}>
                    Recibe alimentos para tu comunidad.
                  </Text>
                </View>
                <Feather
                  name={rol === 'receptor' ? 'check-circle' : 'circle'}
                  size={22}
                  color={rol === 'receptor' ? colores.primary : colores.mutedForeground}
                />
              </View>
            </Tarjeta>
            {error ? <MensajeError texto={error} /> : null}
            <Boton titulo="Continuar" onPress={() => cambiarPaso(2)} icono="arrow-right" />
          </View>
        ) : null}

        {paso === 2 ? (
          <View style={styles.seccion}>
            <Text style={[styles.titulo, { color: colores.foreground }]}>
              Crea tu acceso
            </Text>
            <Text style={[styles.subtitulo, { color: colores.mutedForeground }]}>
              Usaremos estos datos para identificar a la persona responsable.
            </Text>
            <CampoTexto
              etiqueta="Nombre de la persona responsable"
              valor={nombre}
              alCambiar={setNombre}
              marcador="Nombre y apellido"
              autocompletar="name"
              testID="registro-nombre"
            />
            <CampoTexto
              etiqueta="Correo electrónico"
              valor={correo}
              alCambiar={setCorreo}
              marcador="nombre@organizacion.org"
              teclado="email-address"
              capitalizacion="none"
              autocompletar="email"
              testID="registro-correo"
            />
            <CampoTexto
              etiqueta="Contraseña"
              valor={contrasena}
              alCambiar={setContrasena}
              marcador="Al menos 8 caracteres"
              seguro
              autocompletar="new-password"
              testID="registro-contrasena"
            />
            {error ? <MensajeError texto={error} /> : null}
            <View style={styles.botonesPaso}>
              <Boton
                titulo="Atrás"
                variante="secundario"
                onPress={() => cambiarPaso(1)}
              />
              <Boton
                titulo="Continuar"
                onPress={() => {
                  setError('');
                  if (validarDatosDeAcceso()) cambiarPaso(3);
                }}
                icono="arrow-right"
              />
            </View>
          </View>
        ) : null}

        {paso === 3 ? (
          <View style={styles.seccion}>
            <Text style={[styles.titulo, { color: colores.foreground }]}>
              Datos de la organización
            </Text>
            <Text style={[styles.subtitulo, { color: colores.mutedForeground }]}>
              {rol === 'donador'
                ? 'Cuéntanos qué tipo de negocio ofrecerá alimentos.'
                : 'Indica a quién representa tu organización receptora.'}
            </Text>

            <Text style={[styles.etiqueta, { color: colores.foreground }]}>
              Tipo de organización
            </Text>
            <View style={styles.opciones}>
              {opciones.map((opcion) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: tipo === opcion.valor }}
                  key={opcion.valor}
                  onPress={() => setTipo(opcion.valor)}
                  style={[
                    styles.opcion,
                    {
                      backgroundColor:
                        tipo === opcion.valor ? colores.secondary : colores.card,
                      borderColor:
                        tipo === opcion.valor ? colores.primary : colores.border,
                    },
                  ]}
                  testID={`tipo-${opcion.valor}`}
                >
                  <Text
                    style={[
                      styles.opcionTexto,
                      { color: colores.foreground },
                    ]}
                  >
                    {opcion.titulo}
                  </Text>
                  {tipo === opcion.valor ? (
                    <Feather name="check" size={17} color={colores.primary} />
                  ) : null}
                </Pressable>
              ))}
            </View>

            <CampoTexto
              etiqueta="Teléfono de contacto"
              valor={telefono}
              alCambiar={setTelefono}
              marcador="55 1234 5678"
              teclado="phone-pad"
              testID="registro-telefono"
            />
            <CampoTexto
              etiqueta="Dirección"
              valor={direccion}
              alCambiar={setDireccion}
              marcador="Calle, número, colonia y ciudad"
              testID="registro-direccion"
            />
            {rol === 'receptor' ? (
              <CampoTexto
                etiqueta="Capacidad de atención"
                valor={capacidad}
                alCambiar={setCapacidad}
                marcador="Personas que puede atender"
                teclado="number-pad"
                testID="registro-capacidad"
              />
            ) : null}

            <View style={styles.ubicacion}>
              <View style={styles.encabezadoUbicacion}>
                <View style={styles.textoUbicacion}>
                  <Text style={[styles.etiqueta, { color: colores.foreground }]}>
                    Ubicación en el mapa
                  </Text>
                  <Text style={[styles.ayuda, { color: colores.mutedForeground }]}>
                    Necesaria para coordinar entregas cercanas.
                  </Text>
                </View>
              </View>
              <Boton
                titulo={coordenadas ? 'Actualizar mi ubicación' : 'Usar mi ubicación actual'}
                variante="secundario"
                icono="map-pin"
                onPress={() => void usarUbicacionActual()}
                cargando={cargandoUbicacion}
                testID="usar-ubicacion"
              />
              {permisoBloqueado && Platform.OS !== 'web' ? (
                <Boton
                  titulo="Abrir ajustes de ubicación"
                  variante="texto"
                  onPress={() => void abrirAjustes()}
                />
              ) : null}
              {coordenadas ? (
                <MapaUbicacion
                  latitud={coordenadas.latitud}
                  longitud={coordenadas.longitud}
                />
              ) : null}
            </View>

            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: aceptaPrivacidad }}
              onPress={() => setAceptaPrivacidad((actual) => !actual)}
              style={styles.privacidad}
              testID="aceptar-privacidad"
            >
              <View
                style={[
                  styles.cajaPrivacidad,
                  {
                    backgroundColor: aceptaPrivacidad
                      ? colores.primary
                      : colores.card,
                    borderColor: aceptaPrivacidad
                      ? colores.primary
                      : colores.border,
                  },
                ]}
              >
                {aceptaPrivacidad ? (
                  <Feather name="check" size={15} color={colores.primaryForeground} />
                ) : null}
              </View>
              <Text style={[styles.textoPrivacidad, { color: colores.foreground }]}>
                He leído y acepto el aviso de privacidad.
              </Text>
            </Pressable>
            <Text style={[styles.aviso, { color: colores.mutedForeground }]}>
              Se guardarán tus datos de contacto, dirección y ubicación para
              facilitar la coordinación de donaciones.
            </Text>

            {error ? <MensajeError texto={error} /> : null}
            <View style={styles.botonesPaso}>
              <Boton
                titulo="Atrás"
                variante="secundario"
                onPress={() => cambiarPaso(2)}
              />
              <Boton
                titulo="Crear cuenta"
                onPress={() => void crearCuenta()}
                cargando={cargando}
                testID="crear-cuenta-final"
              />
            </View>
          </View>
        ) : null}
      </KeyboardAwareScrollViewCompat>
    </ContenedorPantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { flexGrow: 1, padding: 22, paddingBottom: 34 },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 28,
  },
  volver: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  progreso: { flex: 1, flexDirection: 'row', gap: 6 },
  paso: { flex: 1, height: 5, borderRadius: 5 },
  contador: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  seccion: { gap: 18 },
  titulo: { fontSize: 27, lineHeight: 34, fontFamily: 'Inter_700Bold' },
  subtitulo: { marginTop: -9, fontSize: 15, lineHeight: 22, fontFamily: 'Inter_400Regular' },
  tarjetaRol: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  iconoRol: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rolTexto: { flex: 1, gap: 4 },
  rolTitulo: { fontSize: 17, fontFamily: 'Inter_700Bold' },
  rolDescripcion: { fontSize: 13, lineHeight: 18, fontFamily: 'Inter_400Regular' },
  etiqueta: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  opciones: { gap: 9 },
  opcion: {
    minHeight: 49,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  opcionTexto: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  ubicacion: { gap: 11 },
  encabezadoUbicacion: { flexDirection: 'row', alignItems: 'center' },
  textoUbicacion: { gap: 4 },
  ayuda: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  privacidad: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  cajaPrivacidad: {
    width: 23,
    height: 23,
    borderWidth: 1,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoPrivacidad: { flex: 1, fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  aviso: { marginTop: -9, fontSize: 12, lineHeight: 17, fontFamily: 'Inter_400Regular' },
  botonesPaso: { flexDirection: 'row', gap: 10, marginTop: 3 },
});
