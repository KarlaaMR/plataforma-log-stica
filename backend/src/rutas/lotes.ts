import { Router } from "express";
import {
  cercanos,
  crear,
  listarPropios,
  obtenerCercano,
  obtenerPropio,
  resumenDonador,
  resumenReceptor,
} from "../controladores/lotesControlador.js";
import { autenticarJWT } from "../middlewares/autenticarJWT.js";
import { autorizarRol } from "../middlewares/autorizarRol.js";
import { validarSolicitud } from "../middlewares/validarSolicitud.js";
import {
  esquemaCrearLote,
  esquemaIdentificador,
  esquemaListarLotes,
  esquemaRadioCercano,
} from "../servicios/esquemasLogistica.js";

const rutasLotes = Router();
const soloDonador = [autenticarJWT, autorizarRol("donador")];
const soloReceptor = [autenticarJWT, autorizarRol("receptor")];

rutasLotes.get(
  "/lotes/cercanos",
  ...soloReceptor,
  validarSolicitud(esquemaRadioCercano, "query"),
  cercanos,
);
rutasLotes.get(
  "/lotes/cercanos/:id",
  ...soloReceptor,
  validarSolicitud(esquemaIdentificador, "params"),
  obtenerCercano,
);
rutasLotes.get(
  "/donador/resumen",
  ...soloDonador,
  resumenDonador,
);
rutasLotes.get(
  "/receptor/resumen",
  ...soloReceptor,
  resumenReceptor,
);
rutasLotes.post(
  "/lotes",
  ...soloDonador,
  validarSolicitud(esquemaCrearLote),
  crear,
);
rutasLotes.get(
  "/lotes",
  ...soloDonador,
  validarSolicitud(esquemaListarLotes, "query"),
  listarPropios,
);
rutasLotes.get(
  "/lotes/:id",
  ...soloDonador,
  validarSolicitud(esquemaIdentificador, "params"),
  obtenerPropio,
);

export default rutasLotes;
