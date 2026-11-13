/**
 * Dominio base de la API. Las rutas generadas ya incluyen el prefijo /api.
 * En Replit se toma el dominio del entorno; fuera de Replit se puede definir
 * EXPO_PUBLIC_API_URL con el dominio público del backend.
 */
const dominioConfigurado =
  process.env.EXPO_PUBLIC_API_URL ?? process.env.EXPO_PUBLIC_DOMAIN;

function normalizarDominio(dominio: string | undefined): string {
  if (!dominio) return '';
  const url = /^https?:\/\//i.test(dominio) ? dominio : `https://${dominio}`;
  return url.replace(/\/+$/, '').replace(/\/api$/i, '');
}

export const API_URL = normalizarDominio(dominioConfigurado);
