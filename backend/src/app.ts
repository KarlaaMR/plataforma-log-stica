import express from "express";
import cors from "cors";
import rutasAPI from "./rutas/index.js";
import { manejarErrores } from "./middlewares/manejarErrores.js";
import type { RespuestaAPI } from "./utils/respuesta.js";

const aplicacion = express();

aplicacion.disable("x-powered-by");
aplicacion.use(cors());
aplicacion.use(express.json({ limit: "1mb" }));
aplicacion.use("/api", rutasAPI);

aplicacion.use((_solicitud, respuesta) => {
  const cuerpo: RespuestaAPI<null> = {
    ok: false,
    datos: null,
    mensaje: "La ruta solicitada no existe.",
  };

  respuesta.status(404).json(cuerpo);
});

aplicacion.use(manejarErrores);

export default aplicacion;
