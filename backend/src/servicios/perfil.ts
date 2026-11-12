import { grupoConexiones } from "../config/baseDatos.js";
import { ErrorAplicacion } from "../utils/errores.js";

export interface PerfilUsuario {
  id: string;
  nombre: string;
  correo: string;
  rol: "donador" | "receptor";
  creado_en: Date;
  nombre_organizacion: string | null;
  tipo: string | null;
  telefono: string | null;
  direccion: string | null;
  capacidad: number | null;
  latitud: number | null;
  longitud: number | null;
}

export async function obtenerPerfil(idUsuario: string): Promise<PerfilUsuario> {
  const resultado = await grupoConexiones.query<PerfilUsuario>(
    `SELECT
       usuario.id,
       usuario.nombre,
       usuario.correo,
       usuario.rol,
       usuario.creado_en,
       COALESCE(donador.razon_social, receptor.nombre_organizacion)
         AS nombre_organizacion,
       COALESCE(donador.tipo, receptor.tipo) AS tipo,
       COALESCE(donador.telefono, receptor.telefono) AS telefono,
       COALESCE(donador.direccion, receptor.direccion) AS direccion,
       receptor.capacidad,
       ST_Y(COALESCE(donador.ubicacion, receptor.ubicacion)::GEOMETRY)
         AS latitud,
       ST_X(COALESCE(donador.ubicacion, receptor.ubicacion)::GEOMETRY)
         AS longitud
     FROM usuario
     LEFT JOIN donador
       ON donador.usuario_id = usuario.id
     LEFT JOIN receptor
       ON receptor.usuario_id = usuario.id
     WHERE usuario.id = $1
     LIMIT 1`,
    [idUsuario],
  );

  const perfil = resultado.rows[0];

  if (!perfil) {
    throw new ErrorAplicacion(404, "No se encontró el perfil.");
  }

  return perfil;
}

export async function guardarTokenNotificacion(
  idUsuario: string,
  token: string,
): Promise<{ guardado: boolean }> {
  const resultado = await grupoConexiones.query(
    `UPDATE usuario
     SET token_notificacion = $1
     WHERE id = $2
     RETURNING id`,
    [token, idUsuario],
  );

  if (resultado.rowCount === 0) {
    throw new ErrorAplicacion(404, "No se encontró la cuenta.");
  }

  return { guardado: true };
}
