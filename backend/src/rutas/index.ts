import { Router } from "express";
import rutasAuth from "./auth.js";
import rutasCatalogo from "./catalogo.js";
import rutasPerfil from "./perfil.js";
import { responderExito } from "../utils/respuesta.js";

const rutasAPI = Router();

rutasAPI.get("/healthz", (_solicitud, respuesta) => {
  responderExito(
    respuesta,
    200,
    { estado: "disponible" },
    "El servicio está disponible.",
  );
});

rutasAPI.use("/auth", rutasAuth);
rutasAPI.use("/perfil", rutasPerfil);
rutasAPI.use("/", rutasCatalogo);

export default rutasAPI;
