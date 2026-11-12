import { Router } from "express";
import {
  listar,
  marcarLeida,
  noLeidas,
} from "../controladores/notificacionesControlador.js";
import { autenticarJWT } from "../middlewares/autenticarJWT.js";
import { autorizarRol } from "../middlewares/autorizarRol.js";
import { validarSolicitud } from "../middlewares/validarSolicitud.js";
import { esquemaIdentificador } from "../servicios/esquemasLogistica.js";

const rutasNotificaciones = Router();
const requiereCuenta = [
  autenticarJWT,
  autorizarRol("donador", "receptor"),
];

rutasNotificaciones.get("/no-leidas", ...requiereCuenta, noLeidas);
rutasNotificaciones.get("/", ...requiereCuenta, listar);
rutasNotificaciones.put(
  "/:id/leida",
  ...requiereCuenta,
  validarSolicitud(esquemaIdentificador, "params"),
  marcarLeida,
);

export default rutasNotificaciones;
