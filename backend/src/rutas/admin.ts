import { Router } from "express";
import { ejecutarCron } from "../controladores/adminControlador.js";
import { autenticarJWT } from "../middlewares/autenticarJWT.js";
import { autorizarRol } from "../middlewares/autorizarRol.js";

const rutasAdmin = Router();

rutasAdmin.post(
  "/ejecutar-cron",
  autenticarJWT,
  autorizarRol("admin"),
  ejecutarCron,
);

export default rutasAdmin;
