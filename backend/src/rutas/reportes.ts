import { Router } from "express";
import { consultar } from "../controladores/reportesControlador.js";
import { autenticarJWT } from "../middlewares/autenticarJWT.js";
import { autorizarRol } from "../middlewares/autorizarRol.js";

const rutasReportes = Router();

rutasReportes.get(
  "/",
  autenticarJWT,
  autorizarRol("donador", "receptor"),
  consultar,
);

export default rutasReportes;
