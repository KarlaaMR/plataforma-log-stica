import type { PoolClient } from "pg";
import { grupoConexiones } from "../config/baseDatos.js";
import { registrarError } from "./registrador.js";

export async function ejecutarTransaccion<T>(
  operacion: (cliente: PoolClient) => Promise<T>,
): Promise<T> {
  const cliente = await grupoConexiones.connect();

  try {
    await cliente.query("BEGIN");
    const resultado = await operacion(cliente);
    await cliente.query("COMMIT");
    return resultado;
  } catch (error) {
    try {
      await cliente.query("ROLLBACK");
    } catch (errorReversion) {
      registrarError("No se pudo revertir la transacción.", errorReversion);
    }

    throw error;
  } finally {
    cliente.release();
  }
}
