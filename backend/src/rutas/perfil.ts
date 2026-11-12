import { Router } from "express";
import {
  actualizarTokenNotificacion,
  obtener,
} from "../controladores/perfilControlador.js";
import { autenticarJWT } from "../middlewares/autenticarJWT.js";
import { autorizarRol } from "../middlewares/autorizarRol.js";
import { validarSolicitud } from "../middlewares/validarSolicitud.js";
import { esquemaTokenNotificacion } from "../servicios/esquemas.js";

const rutasPerfil = Router();
const requiereCuenta = [
  autenticarJWT,
  autorizarRol("donador", "receptor"),
];

rutasPerfil.get("/", ...requiereCuenta, obtener);
rutasPerfil.put(
  "/token-notificacion",
  ...requiereCuenta,
  validarSolicitud(esquemaTokenNotificacion),
  actualizarTokenNotificacion,
);

export default rutasPerfil;
