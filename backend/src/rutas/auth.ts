import { Router } from "express";
import {
  iniciar,
  registrar,
} from "../controladores/authControlador.js";
import { validarSolicitud } from "../middlewares/validarSolicitud.js";
import {
  esquemaInicioSesion,
  esquemaRegistro,
} from "../servicios/esquemas.js";

const rutasAuth = Router();

rutasAuth.post(
  "/registro",
  validarSolicitud(esquemaRegistro),
  registrar,
);
rutasAuth.post(
  "/login",
  validarSolicitud(esquemaInicioSesion),
  iniciar,
);

export default rutasAuth;
