import { Router } from "express";
import {
  cancelar,
  confirmar,
  listarPropias,
  recibir,
  solicitar,
} from "../controladores/donacionesControlador.js";
import { autenticarJWT } from "../middlewares/autenticarJWT.js";
import { autorizarRol } from "../middlewares/autorizarRol.js";
import { validarSolicitud } from "../middlewares/validarSolicitud.js";
import {
  esquemaIdentificador,
  esquemaSolicitarDonacion,
} from "../servicios/esquemasLogistica.js";

const rutasDonaciones = Router();
const soloDonador = [autenticarJWT, autorizarRol("donador")];
const soloReceptor = [autenticarJWT, autorizarRol("receptor")];
const donadorOReceptor = [
  autenticarJWT,
  autorizarRol("donador", "receptor"),
];

rutasDonaciones.post(
  "/solicitar",
  ...soloReceptor,
  validarSolicitud(esquemaSolicitarDonacion),
  solicitar,
);
rutasDonaciones.get("/", ...donadorOReceptor, listarPropias);
rutasDonaciones.put(
  "/:id/confirmar-entrega",
  ...soloDonador,
  validarSolicitud(esquemaIdentificador, "params"),
  confirmar,
);
rutasDonaciones.put(
  "/:id/confirmar-recepcion",
  ...soloReceptor,
  validarSolicitud(esquemaIdentificador, "params"),
  recibir,
);
rutasDonaciones.put(
  "/:id/cancelar",
  ...donadorOReceptor,
  validarSolicitud(esquemaIdentificador, "params"),
  cancelar,
);

export default rutasDonaciones;
