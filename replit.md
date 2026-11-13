# Plataforma Logística para Banco de Alimentos

Aplicación Expo en español que conecta organizaciones donadoras de alimentos con organizaciones receptoras.

## Run & Operate

- `pnpm --filter @workspace/mobile run dev` — iniciar Expo para probar la app en Expo Go.
- `pnpm --filter @workspace/mobile run typecheck` — revisar los tipos de la app móvil.
- `pnpm --filter @workspace/api-spec run codegen` — regenerar el cliente a partir del contrato OpenAPI.
- `pnpm --filter @workspace/backend run dev` — iniciar la API Express.
- El cliente móvil obtiene el dominio de `EXPO_PUBLIC_DOMAIN`; para otro entorno se puede definir `EXPO_PUBLIC_API_URL`.
- El backend usa PostgreSQL en Supabase y requiere `SUPABASE_DATABASE_URL` y `JWT_SECRET` en Secrets.
- En Replit, inicia el workflow `artifacts/mobile: expo` y escanea su código QR con Expo Go.

## Stack

- pnpm workspaces, Node.js 24 y TypeScript.
- App: React Native, Expo Router y Expo Go.
- API: Node.js, Express y TypeScript.
- Base de datos: PostgreSQL con PostGIS en Supabase.
- Autenticación: JWT; token móvil almacenado con `expo-secure-store`.
- Ubicación y mapa: `expo-location` y `react-native-maps`.
- Contrato API: OpenAPI; cliente generado con Orval y React Query.

## Where things live

- `artifacts/mobile/app/` — rutas, acceso, registro, inicio y perfil.
- `artifacts/mobile/context/SessionContext.tsx` — restauración y cierre de sesión.
- `artifacts/mobile/constants/api.ts` — dominio de la API móvil.
- `artifacts/mobile/constants/colors.ts` — colores y tema visual.
- `backend/src/rutas/` — rutas de la API.
- `lib/api-spec/openapi.yaml` — contrato fuente para el cliente móvil.
- `database/` — esquema, índices, semillas, datos de prueba y diccionario.

## Architecture decisions

- La app conserva la estructura del monorepo importado y consume las rutas existentes del backend.
- Las secciones de inventario, publicación, necesidades y donaciones quedan señaladas para las fases posteriores.

## Product

Las organizaciones pueden crear una cuenta como donadoras o receptoras, registrar su ubicación y consultar los datos de su perfil. Las pantallas de las fases 5 y 6 aparecen como marcadores de posición.

## User preferences

La interfaz, los nombres visibles y los comentarios nuevos deben mantenerse en español.

## Gotchas

- El registro requiere permiso de ubicación y coordenadas válidas porque el backend exige latitud y longitud.
- Expo Push Notifications necesita permiso del dispositivo y la asociación del proyecto Expo para obtener un token de envío.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
