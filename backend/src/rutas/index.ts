import { Router } from "express";
import rutasAuth from "./auth.js";
import rutasCatalogo from "./catalogo.js";
import rutasPerfil from "./perfil.js";
import rutasLotes from "./lotes.js";
import rutasNecesidades from "./necesidades.js";
import rutasDonaciones from "./donaciones.js";
import rutasNotificaciones from "./notificaciones.js";
import rutasReportes from "./reportes.js";
import rutasAdmin from "./admin.js";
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
rutasAPI.use("/", rutasLotes);
rutasAPI.use("/necesidades", rutasNecesidades);
rutasAPI.use("/donaciones", rutasDonaciones);
rutasAPI.use("/notificaciones", rutasNotificaciones);
rutasAPI.use("/reportes", rutasReportes);
rutasAPI.use("/admin", rutasAdmin);
rutasAPI.use("/", rutasCatalogo);

export default rutasAPI;
