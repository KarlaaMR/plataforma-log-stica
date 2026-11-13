import {
  actualizarTokenNotificacion as solicitudTokenNotificacion,
  iniciarSesion as solicitudInicioSesion,
  registrarCuenta as solicitudRegistro,
  setAuthTokenGetter,
} from '@workspace/api-client-react';
import type {
  DatosInicioSesion,
  DatosRegistro,
  DatosSesion,
} from '@workspace/api-client-react';
import { API_URL } from '@/constants/api';

let tokenActual: string | null = null;
setAuthTokenGetter(() => tokenActual);

/** Token leído por el fetch compartido antes de cada solicitud. */
export function establecerTokenAPI(token: string | null) {
  tokenActual = token;
}

/** Evita solicitudes nativas sin un dominio de API configurado. */
function validarConfiguracionAPI() {
  if (!API_URL) {
    throw new Error(
      'Falta configurar EXPO_PUBLIC_API_URL o el dominio de Replit para conectar con la API.',
    );
  }
}

export async function iniciarSesionAPI(
  datos: DatosInicioSesion,
): Promise<DatosSesion> {
  validarConfiguracionAPI();
  const respuesta = await solicitudInicioSesion(datos);
  return respuesta.datos;
}

export async function registrarCuentaAPI(
  datos: DatosRegistro,
): Promise<DatosSesion> {
  validarConfiguracionAPI();
  const respuesta = await solicitudRegistro(datos);
  return respuesta.datos;
}

export async function guardarTokenNotificacionAPI(token: string): Promise<void> {
  validarConfiguracionAPI();
  await solicitudTokenNotificacion({ token });
}

/** Convierte los errores de la envoltura de la API en mensajes útiles. */
export function obtenerMensajeError(
  error: unknown,
  mensajeAlternativo = 'Ocurrió un error. Inténtalo de nuevo.',
): string {
  if (error && typeof error === 'object') {
    const errorApi = error as {
      data?: { mensaje?: unknown };
      status?: number;
      message?: string;
    };
    if (typeof errorApi.data?.mensaje === 'string') {
      return errorApi.data.mensaje;
    }
    if (errorApi.status === 401) {
      return 'La sesión venció. Inicia sesión de nuevo.';
    }
    if (
      error instanceof TypeError ||
      /network request failed|failed to fetch/i.test(errorApi.message ?? '')
    ) {
      return 'No se pudo conectar con la API. Revisa tu conexión e inténtalo de nuevo.';
    }
    if (error instanceof Error && error.message.trim()) {
      return error.message;
    }
  }
  return mensajeAlternativo;
}
