import * as SecureStore from 'expo-secure-store';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import type {
  DatosInicioSesion,
  DatosRegistro,
  DatosSesion,
} from '@workspace/api-client-react';
import {
  establecerTokenAPI,
  iniciarSesionAPI,
  registrarCuentaAPI,
} from '@/services/api';
import { registrarNotificaciones } from '@/services/notificaciones';

const CLAVE_SESION = 'plataforma-logistica-sesion';

interface ContextoSesion {
  sesion: DatosSesion | null;
  cargando: boolean;
  iniciarSesion: (datos: DatosInicioSesion) => Promise<void>;
  registrarCuenta: (datos: DatosRegistro) => Promise<void>;
  cerrarSesion: () => Promise<void>;
}

const SesionContext = createContext<ContextoSesion | null>(null);

function esSesionValida(valor: unknown): valor is DatosSesion {
  if (!valor || typeof valor !== 'object') return false;
  const datos = valor as Partial<DatosSesion>;
  return Boolean(
    typeof datos.token === 'string' &&
      datos.usuario &&
      typeof datos.usuario.id === 'string' &&
      typeof datos.usuario.nombre === 'string' &&
      (datos.usuario.rol === 'donador' || datos.usuario.rol === 'receptor'),
  );
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [sesion, setSesion] = useState<DatosSesion | null>(null);
  const [cargando, setCargando] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    let activo = true;

    async function restaurarSesion() {
      try {
        if (Platform.OS === 'web') return;
        const guardada = await SecureStore.getItemAsync(CLAVE_SESION);
        if (!guardada) return;
        const leida: unknown = JSON.parse(guardada);
        if (esSesionValida(leida) && activo) {
          establecerTokenAPI(leida.token);
          setSesion(leida);
        } else if (activo) {
          await SecureStore.deleteItemAsync(CLAVE_SESION);
        }
      } catch (error) {
        console.warn('No se pudo restaurar la sesión guardada.', error);
        if (Platform.OS !== 'web') {
          await SecureStore.deleteItemAsync(CLAVE_SESION).catch(() => undefined);
        }
      } finally {
        if (activo) setCargando(false);
      }
    }

    void restaurarSesion();
    return () => {
      activo = false;
    };
  }, []);

  const guardarSesion = useCallback(async (nuevaSesion: DatosSesion) => {
    try {
      if (Platform.OS !== 'web') {
        await SecureStore.setItemAsync(
          CLAVE_SESION,
          JSON.stringify(nuevaSesion),
        );
      }
    } catch {
      throw new Error('No se pudo guardar la sesión de forma segura.');
    }
    establecerTokenAPI(nuevaSesion.token);
    setSesion(nuevaSesion);
  }, []);

  const iniciarSesion = useCallback(
    async (datos: DatosInicioSesion) => {
      const nuevaSesion = await iniciarSesionAPI(datos);
      await guardarSesion(nuevaSesion);
    },
    [guardarSesion],
  );

  const registrarCuenta = useCallback(
    async (datos: DatosRegistro) => {
      const nuevaSesion = await registrarCuentaAPI(datos);
      await guardarSesion(nuevaSesion);
    },
    [guardarSesion],
  );

  const cerrarSesion = useCallback(async () => {
    establecerTokenAPI(null);
    setSesion(null);
    queryClient.clear();
    if (Platform.OS !== 'web') {
      await SecureStore.deleteItemAsync(CLAVE_SESION).catch((error: unknown) =>
        console.warn('No se pudo borrar la sesión guardada.', error),
      );
    }
  }, [queryClient]);

  useEffect(() => {
    if (sesion) void registrarNotificaciones();
  }, [sesion]);

  const valor = useMemo(
    () => ({ sesion, cargando, iniciarSesion, registrarCuenta, cerrarSesion }),
    [sesion, cargando, iniciarSesion, registrarCuenta, cerrarSesion],
  );

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}

export function useSesion() {
  const contexto = useContext(SesionContext);
  if (!contexto) {
    throw new Error('useSesion debe usarse dentro de SessionProvider.');
  }
  return contexto;
}
