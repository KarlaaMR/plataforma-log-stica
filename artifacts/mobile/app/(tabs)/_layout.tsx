import React from 'react';
import { Platform, StyleSheet, useColorScheme, View } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { Feather } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { Redirect, Tabs, type Href } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ContenedorPantalla } from '@/components/ContenedorPantalla';
import { IndicadorCarga } from '@/components/Indicadores';
import { useSesion } from '@/context/SessionContext';

const PESTANAS = {
  donador: [
    { ruta: 'index', titulo: 'Inicio', icono: 'home', simbolo: 'house', simboloSeleccionado: 'house.fill', iconoMaterial: 'home' },
    { ruta: 'seccion2', titulo: 'Inventario', icono: 'archive', simbolo: 'shippingbox', simboloSeleccionado: 'shippingbox.fill', iconoMaterial: 'inventory_2' },
    { ruta: 'seccion3', titulo: 'Publicar', icono: 'plus-circle', simbolo: 'plus.app', simboloSeleccionado: 'plus.app.fill', iconoMaterial: 'add_box' },
    { ruta: 'donaciones', titulo: 'Donaciones', icono: 'heart', simbolo: 'heart', simboloSeleccionado: 'heart.fill', iconoMaterial: 'volunteer_activism' },
    { ruta: 'perfil', titulo: 'Perfil', icono: 'user', simbolo: 'person.crop.circle', simboloSeleccionado: 'person.crop.circle.fill', iconoMaterial: 'person' },
  ],
  receptor: [
    { ruta: 'index', titulo: 'Inicio', icono: 'home', simbolo: 'house', simboloSeleccionado: 'house.fill', iconoMaterial: 'home' },
    { ruta: 'seccion2', titulo: 'Cerca de mí', icono: 'map-pin', simbolo: 'location', simboloSeleccionado: 'location.fill', iconoMaterial: 'near_me' },
    { ruta: 'seccion3', titulo: 'Necesidades', icono: 'clipboard', simbolo: 'list.bullet.rectangle', simboloSeleccionado: 'list.bullet.rectangle.fill', iconoMaterial: 'assignment' },
    { ruta: 'donaciones', titulo: 'Donaciones', icono: 'heart', simbolo: 'heart', simboloSeleccionado: 'heart.fill', iconoMaterial: 'volunteer_activism' },
    { ruta: 'perfil', titulo: 'Perfil', icono: 'user', simbolo: 'person.crop.circle', simboloSeleccionado: 'person.crop.circle.fill', iconoMaterial: 'person' },
  ],
} as const;

type Pestana =
  (typeof PESTANAS)[keyof typeof PESTANAS][number];

function NativeTabLayout({ pestanas }: { pestanas: readonly Pestana[] }) {
  return (
    <NativeTabs>
      {pestanas.map((pestana) => (
        <NativeTabs.Trigger key={pestana.ruta} name={pestana.ruta}>
          <NativeTabs.Trigger.Icon
            sf={{
              default: pestana.simbolo,
              selected: pestana.simboloSeleccionado,
            }}
            md={pestana.iconoMaterial}
          />
          <NativeTabs.Trigger.Label>{pestana.titulo}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}

function ClassicTabLayout({ pestanas }: { pestanas: readonly Pestana[] }) {
  const colors = useColors();
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const isDark = colorScheme === 'dark';
  const isIOS = Platform.OS === 'ios';
  const isWeb = Platform.OS === 'web';

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        headerShown: false,
        tabBarLabelStyle: { fontSize: 10, fontFamily: 'Inter_500Medium' },
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: isIOS ? 'transparent' : colors.background,
          borderTopWidth: isWeb ? 1 : 0,
          borderTopColor: colors.border,
          elevation: 0,
          paddingBottom: isWeb ? 0 : insets.bottom,
          ...(isWeb ? { height: 84 } : {}),
        },
        tabBarBackground: () =>
          isIOS ? (
            <BlurView
              intensity={100}
              tint={isDark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            />
          ) : isWeb ? (
            <View
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: colors.background },
              ]}
            />
          ) : null,
      }}
    >
      {pestanas.map((pestana) => (
        <Tabs.Screen
          key={pestana.ruta}
          name={pestana.ruta}
          options={{
            title: pestana.titulo,
            tabBarLabel: pestana.titulo,
            tabBarIcon: ({ color, size }) => (
              <Feather
                name={pestana.icono}
                size={size ?? 21}
                color={typeof color === 'string' ? color : colors.primary}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

export default function TabLayout() {
  const { sesion, cargando } = useSesion();
  if (cargando) {
    return (
      <ContenedorPantalla>
        <IndicadorCarga texto="Cargando tu espacio…" />
      </ContenedorPantalla>
    );
  }
  if (!sesion) return <Redirect href={'/(auth)/login' as Href} />;

  const pestanas = PESTANAS[sesion.usuario.rol];
  if (Platform.OS === 'ios' && isLiquidGlassAvailable()) {
    return <NativeTabLayout pestanas={pestanas} />;
  }
  return <ClassicTabLayout pestanas={pestanas} />;
}
