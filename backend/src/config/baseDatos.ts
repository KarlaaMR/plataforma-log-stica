import { Pool } from "pg";
import { configuracion } from "./entorno.js";
import { registrarError } from "../utils/registrador.js";

export const grupoConexiones = new Pool({
  connectionString: configuracion.urlBaseDatos,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

grupoConexiones.on("error", (error) => {
  registrarError("Error inesperado en una conexión inactiva de PostgreSQL.", error);
});

export async function probarConexion(): Promise<void> {
  await grupoConexiones.query("SELECT 1 AS conexion_correcta");
}

export async function cerrarConexiones(): Promise<void> {
  await grupoConexiones.end();
}
