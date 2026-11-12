import cron from "node-cron";
import { registrarError, registrarInfo } from "../utils/registrador.js";
import { ejecutarTransaccion } from "../utils/transaccion.js";

let tareaDiaria: ReturnType<typeof cron.schedule> | null = null;

export async function ejecutarTareasDeVencimiento(): Promise<{
  lotes_vencidos: number;
  necesidades_desactivadas: number;
}> {
  return ejecutarTransaccion(async (cliente) => {
    const lotes = await cliente.query(
      `UPDATE lote
       SET estatus = 'vencido'
       WHERE estatus = 'disponible'
         AND fecha_caducidad < CURRENT_DATE`,
    );
    const necesidades = await cliente.query(
      `UPDATE necesidad
       SET activa = FALSE
       WHERE activa = TRUE
         AND vigencia < CURRENT_DATE`,
    );

    return {
      lotes_vencidos: lotes.rowCount ?? 0,
      necesidades_desactivadas: necesidades.rowCount ?? 0,
    };
  });
}

export function iniciarCronDiario(): void {
  if (tareaDiaria) {
    return;
  }

  tareaDiaria = cron.schedule(
    "0 0 * * *",
    () => {
      void ejecutarTareasDeVencimiento()
        .then((resultado) => {
          registrarInfo(
            `Cron diario: ${resultado.lotes_vencidos} lotes vencidos y ${resultado.necesidades_desactivadas} necesidades desactivadas.`,
          );
        })
        .catch((error: unknown) => {
          registrarError("Falló la tarea diaria de vencimientos.", error);
        });
    },
    { timezone: "America/Mexico_City" },
  );

  registrarInfo("Tarea diaria de vencimientos programada.");
}

export async function cerrarCronDiario(): Promise<void> {
  if (!tareaDiaria) {
    return;
  }

  await tareaDiaria.stop();
  tareaDiaria = null;
}
