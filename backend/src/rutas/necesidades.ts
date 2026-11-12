import { Router } from "express";
import {
  cancelar,
  crear,
  listarPropias,
} from "../controladores/necesidadesControlador.js";
import { autenticarJWT } from "../middlewares/autenticarJWT.js";
import { autorizarRol } from "../middlewares/autorizarRol.js";
import { validarSolicitud } from "../middlewares/validarSolicitud.js";
import {
  esquemaCrearNecesidad,
  esquemaIdentificador,
} from "../servicios/esquemasLogistica.js";

const rutasNecesidades = Router();
const soloReceptor = [autenticarJWT, autorizarRol("receptor")];

rutasNecesidades.post(
  "/",
  ...soloReceptor,
  validarSolicitud(esquemaCrearNecesidad),
  crear,
);
rutasNecesidades.get("/", ...soloReceptor, listarPropias);
rutasNecesidades.put(
  "/:id/cancelar",
  ...soloReceptor,
  validarSolicitud(esquemaIdentificador, "params"),
  cancelar,
);

export default rutasNecesidades;
