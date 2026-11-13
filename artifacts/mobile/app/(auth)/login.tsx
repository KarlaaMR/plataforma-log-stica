import React, { useState } from 'react';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Link, router, type Href } from 'expo-router';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { Boton } from '@/components/Boton';
import { CampoTexto } from '@/components/CampoTexto';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { MensajeError } from '@/components/Indicadores';
import { Tarjeta } from '@/components/Tarjeta';
import { useColors } from '@/hooks/useColors';
import { useSesion } from '@/context/SessionContext';
import { obtenerMensajeError } from '@/services/api';

export default function PantallaInicioSesion() {
  const colores = useColors();
  const { iniciarSesion } = useSesion();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  async function entrar() {
    Keyboard.dismiss();
    setError('');
    if (!correo.trim() || !contrasena) {
      setError('Escribe tu correo y contraseña para continuar.');
      return;
    }
    setCargando(true);
    try {
      await iniciarSesion({ correo: correo.trim(), contrasena });
      router.replace('/(tabs)');
    } catch (fallo) {
      const mensaje = obtenerMensajeError(fallo, 'No se pudo iniciar sesión.');
      setError(
        /correo o contraseña incorrectos/i.test(mensaje)
          ? 'Correo o contraseña incorrectos'
          : mensaje,
      );
    } finally {
      setCargando(false);
    }
  }

  return (
    <ContenedorPantalla>
      <KeyboardAwareScrollViewCompat
        bottomOffset={28}
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.marca}>
          <View style={[styles.iconoMarca, { backgroundColor: colores.primary }]}>
            <Feather name="heart" size={24} color={colores.primaryForeground} />
          </View>
          <Text style={[styles.nombreMarca, { color: colores.primary }]}>
            Red de alimentos
          </Text>
        </View>

        <View style={styles.intro}>
          <Text style={[styles.titulo, { color: colores.foreground }]}>
            Alimentos que llegan más lejos.
          </Text>
          <Text style={[styles.subtitulo, { color: colores.mutedForeground }]}>
            Ingresa para coordinar donaciones con organizaciones cercanas.
          </Text>
        </View>

        <Tarjeta style={styles.tarjeta}>
          <View style={styles.formulario}>
            <CampoTexto
              etiqueta="Correo electrónico"
              valor={correo}
              alCambiar={setCorreo}
              marcador="nombre@organizacion.org"
              teclado="email-address"
              capitalizacion="none"
              autocompletar="email"
              testID="campo-correo"
            />
            <CampoTexto
              etiqueta="Contraseña"
              valor={contrasena}
              alCambiar={setContrasena}
              marcador="Tu contraseña"
              seguro
              autocompletar="current-password"
              testID="campo-contrasena"
            />
            {error ? <MensajeError texto={error} /> : null}
            <Boton
              titulo="Entrar"
              onPress={() => void entrar()}
              cargando={cargando}
              testID="entrar"
            />
          </View>
        </Tarjeta>

        <View style={styles.pie}>
          <Text style={[styles.pieTexto, { color: colores.mutedForeground }]}>
            ¿Tu organización aún no participa?
          </Text>
          <Link href={'/(auth)/register' as Href} asChild>
            <Pressable
              accessibilityRole="button"
              onPress={() => setError('')}
              testID="crear-cuenta"
            >
              <Text style={[styles.enlace, { color: colores.primary }]}>
                Crear cuenta
              </Text>
            </Pressable>
          </Link>
        </View>
      </KeyboardAwareScrollViewCompat>
    </ContenedorPantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 28 },
  marca: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconoMarca: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nombreMarca: { fontSize: 15, fontFamily: 'Inter_700Bold' },
  intro: { gap: 10 },
  titulo: { fontSize: 31, lineHeight: 38, fontFamily: 'Inter_700Bold' },
  subtitulo: { fontSize: 16, lineHeight: 23, fontFamily: 'Inter_400Regular' },
  tarjeta: { padding: 20 },
  formulario: { gap: 18 },
  pie: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
  },
  pieTexto: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  enlace: { fontSize: 14, fontFamily: 'Inter_700Bold' },
});
