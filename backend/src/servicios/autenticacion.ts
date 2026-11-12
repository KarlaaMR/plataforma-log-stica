import bcrypt from "bcrypt";
import { grupoConexiones } from "../config/baseDatos.js";
import { ErrorAplicacion } from "../utils/errores.js";
import { crearTokenJWT } from "../utils/tokenJWT.js";
import type { UsuarioAutenticado } from "../utils/tipos.js";
import type { DatosInicioSesion, DatosRegistro } from "./esquemas.js";

interface UsuarioConContrasena extends UsuarioAutenticado {
  correo: string;
  contrasena_hash: string;
}

export interface SesionCreada {
  token: string;
  usuario: UsuarioAutenticado;
}

export async function registrarCuenta(datos: DatosRegistro): Promise<SesionCreada> {
  const hash = await bcrypt.hash(datos.contrasena, 12);
  const cliente = await grupoConexiones.connect();

  try {
    await cliente.query("BEGIN");

    const resultadoUsuario = await cliente.query<UsuarioAutenticado>(
      `INSERT INTO usuario (nombre, correo, contrasena_hash, rol)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nombre, rol`,
      [datos.nombre, datos.correo, hash, datos.rol],
    );
    const usuario = resultadoUsuario.rows[0];

    if (!usuario) {
      throw new Error("No se pudo crear la cuenta.");
    }

    if (datos.rol === "donador") {
      await cliente.query(
        `INSERT INTO donador
           (usuario_id, razon_social, tipo, telefono, direccion, ubicacion)
         VALUES
           ($1, $2, $3, $4, $5,
            ST_SetSRID(ST_MakePoint($6, $7), 4326)::GEOGRAPHY)`,
        [
          usuario.id,
          datos.nombre,
          datos.tipo,
          datos.telefono,
          datos.direccion,
          datos.longitud,
          datos.latitud,
        ],
      );
    } else {
      await cliente.query(
        `INSERT INTO receptor
           (usuario_id, nombre_organizacion, tipo, capacidad, telefono, direccion, ubicacion)
         VALUES
           ($1, $2, $3, $4, $5, $6,
            ST_SetSRID(ST_MakePoint($7, $8), 4326)::GEOGRAPHY)`,
        [
          usuario.id,
          datos.nombre,
          datos.tipo,
          datos.capacidad,
          datos.telefono,
          datos.direccion,
          datos.longitud,
          datos.latitud,
        ],
      );
    }

    await cliente.query("COMMIT");

    return {
      token: crearTokenJWT(usuario),
      usuario,
    };
  } catch (error) {
    try {
      await cliente.query("ROLLBACK");
    } catch {
      // Se conserva el error original si también falla la reversión.
    }

    throw error;
  } finally {
    cliente.release();
  }
}

export async function iniciarSesion(
  datos: DatosInicioSesion,
): Promise<SesionCreada> {
  const resultado = await grupoConexiones.query<UsuarioConContrasena>(
    `SELECT id, nombre, correo, contrasena_hash, rol
     FROM usuario
     WHERE correo = $1
     LIMIT 1`,
    [datos.correo],
  );
  const usuario = resultado.rows[0];

  if (!usuario || !(await bcrypt.compare(datos.contrasena, usuario.contrasena_hash))) {
    throw new ErrorAplicacion(401, "Correo o contraseña incorrectos.");
  }

  const usuarioPublico: UsuarioAutenticado = {
    id: usuario.id,
    nombre: usuario.nombre,
    rol: usuario.rol,
  };

  return {
    token: crearTokenJWT(usuarioPublico),
    usuario: usuarioPublico,
  };
}
