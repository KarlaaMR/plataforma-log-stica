import "dotenv/config";
import { z } from "zod";

const esquemaEntorno = z.object({
  DATABASE_URL: z.string().optional(),
  SUPABASE_DATABASE_URL: z.string().optional(),
  JWT_SECRET: z.string().min(32, "JWT_SECRET debe tener al menos 32 caracteres."),
  PUERTO: z.coerce.number().int().min(1).max(65535).optional(),
  PORT: z.coerce.number().int().min(1).max(65535).optional(),
});

const resultado = esquemaEntorno.safeParse(process.env);

if (!resultado.success) {
  const mensaje = resultado.error.issues.map((problema) => problema.message).join(" ");
  throw new Error(`La configuración del backend no es válida. ${mensaje}`);
}

const urlBaseDatos =
  resultado.data.SUPABASE_DATABASE_URL?.trim() ||
  resultado.data.DATABASE_URL?.trim();

if (!urlBaseDatos) {
  throw new Error("Configura DATABASE_URL con la conexión de PostgreSQL de Supabase.");
}

if (process.env["REPL_ID"] && !resultado.data.SUPABASE_DATABASE_URL?.trim()) {
  throw new Error(
    "En Replit configura SUPABASE_DATABASE_URL como secreto para evitar usar otra base de datos.",
  );
}

export const configuracion = {
  urlBaseDatos,
  secretoJWT: resultado.data.JWT_SECRET,
  puerto: resultado.data.PORT ?? resultado.data.PUERTO ?? 5000,
};
