import React from 'react';
import { router, type Href } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Boton } from '@/components/Boton';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { Semaforo } from '@/components/Semaforo';
import { Tarjeta } from '@/components/Tarjeta';
import { useSesion } from '@/context/SessionContext';
import { useColors } from '@/hooks/useColors';

export default function Inicio() {
  const colores = useColors();
  const { sesion } = useSesion();
  const donador = sesion?.usuario.rol === 'donador';
  const nombre = sesion?.usuario.nombre.split(' ')[0] ?? 'Hola';

  return (
    <ContenedorPantalla>
      <ScrollView
        contentContainerStyle={styles.contenido}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.encabezado}>
          <View style={styles.marca}>
            <View style={[styles.iconoMarca, { backgroundColor: colores.secondary }]}>
              <Feather name="heart" size={20} color={colores.primary} />
            </View>
            <Text style={[styles.nombreMarca, { color: colores.primary }]}>
              Red de alimentos
            </Text>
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
          <Text style={[styles.rol, { color: colores.mutedForeground }]}>
            {donador ? 'ESPACIO DE DONADOR' : 'ESPACIO DE RECEPTOR'}
          </Text>
          <Text style={[styles.titulo, { color: colores.foreground }]}>
            Hola, {nombre}
          </Text>
          <Text style={[styles.subtitulo, { color: colores.mutedForeground }]}>
            {donador
              ? 'Lo que tu organización comparte puede alimentar a muchas personas.'
              : 'Conectamos las necesidades de tu organización con alimentos disponibles.'}
          </Text>
        </View>

        <Semaforo estado="verde" texto="Tu cuenta está activa" />

        <Tarjeta style={styles.tarjetaPrincipal}>
          <View style={[styles.iconoTarjeta, { backgroundColor: colores.secondary }]}>
            <Feather
              name={donador ? 'package' : 'map'}
              size={23}
              color={colores.primary}
            />
          </View>
          <Text style={[styles.tituloTarjeta, { color: colores.foreground }]}>
            {donador ? 'Comparte alimentos' : 'Encuentra alimentos cerca'}
          </Text>
          <Text style={[styles.textoTarjeta, { color: colores.mutedForeground }]}>
            {donador
              ? 'Completa tu inventario para que las organizaciones receptoras conozcan lo que ofreces.'
              : 'Explora las opciones para conocer las donaciones que pueden apoyar a tu comunidad.'}
          </Text>
          <Boton
            titulo={donador ? 'Ir a publicar' : 'Ver cerca de mí'}
            onPress={() =>
              router.push(
                (donador ? '/(tabs)/seccion3' : '/(tabs)/seccion2') as Href,
              )
            }
            icono={donador ? 'plus' : 'map-pin'}
          />
        </Tarjeta>

        <Tarjeta style={styles.tarjetaPerfil}>
          <View style={styles.perfilContenido}>
            <View style={styles.perfilTexto}>
              <Text style={[styles.tituloTarjeta, { color: colores.foreground }]}>
                Completa tu perfil
              </Text>
              <Text style={[styles.textoTarjeta, { color: colores.mutedForeground }]}>
                Revisa los datos de contacto y la ubicación de tu organización.
              </Text>
            </View>
            <Feather name="arrow-up-right" size={20} color={colores.primary} />
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/(tabs)/perfil' as Href)}
            testID="ver-perfil"
          >
            <Text style={[styles.enlace, { color: colores.primary }]}>
              Ver perfil
            </Text>
          </Pressable>
        </Tarjeta>
      </ScrollView>
    </ContenedorPantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 22, paddingBottom: 112, gap: 22 },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  marca: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  iconoMarca: {
    width: 39,
    height: 39,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nombreMarca: { fontSize: 14, fontFamily: 'Inter_700Bold' },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saludo: { gap: 9, marginTop: 6 },
  rol: { fontSize: 11, letterSpacing: 1.1, fontFamily: 'Inter_700Bold' },
  titulo: { fontSize: 31, fontFamily: 'Inter_700Bold' },
  subtitulo: { fontSize: 15, lineHeight: 22, fontFamily: 'Inter_400Regular' },
  tarjetaPrincipal: { gap: 14, padding: 20 },
  iconoTarjeta: {
    width: 47,
    height: 47,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tituloTarjeta: { fontSize: 17, fontFamily: 'Inter_700Bold' },
  textoTarjeta: { fontSize: 14, lineHeight: 21, fontFamily: 'Inter_400Regular' },
  tarjetaPerfil: { gap: 16, padding: 18 },
  perfilContenido: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  perfilTexto: { flex: 1, gap: 6 },
  enlace: { fontSize: 14, fontFamily: 'Inter_700Bold' },
});
