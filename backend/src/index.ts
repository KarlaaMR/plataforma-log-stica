import { configuracion } from "./config/entorno.js";
import {
  cerrarConexiones,
  probarConexion,
} from "./config/baseDatos.js";
import aplicacion from "./app.js";
import {
  registrarError,
  registrarInfo,
} from "./utils/registrador.js";

async function iniciarServidor(): Promise<void> {
  await probarConexion();
  registrarInfo("Conexión a PostgreSQL establecida.");

  const servidor = aplicacion.listen(configuracion.puerto, () => {
    registrarInfo(`API disponible en el puerto ${configuracion.puerto}.`);
  });

  servidor.on("error", (error) => {
    registrarError("No se pudo iniciar el servidor HTTP.", error);
    process.exitCode = 1;
  });

  const detenerServidor = (): void => {
    servidor.close(() => {
      void cerrarConexiones()
        .then(() => registrarInfo("Conexiones cerradas correctamente."))
        .catch((error: unknown) => {
          registrarError("No se pudieron cerrar las conexiones.", error);
          process.exitCode = 1;
        });
    });
  };

  process.once("SIGINT", detenerServidor);
  process.once("SIGTERM", detenerServidor);
}

void iniciarServidor().catch(async (error: unknown) => {
  registrarError("El backend no pudo iniciar.", error);

  try {
    await cerrarConexiones();
  } catch (errorAlCerrar: unknown) {
    registrarError("No se pudieron cerrar las conexiones tras el fallo.", errorAlCerrar);
  }

  process.exitCode = 1;
});
