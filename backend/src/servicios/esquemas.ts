import { z } from "zod";

const correo = z
  .string({ required_error: "El correo es obligatorio." })
  .trim()
  .email("El correo no tiene un formato válido.")
  .transform((valor) => valor.toLowerCase());

const nombre = z
  .string({ required_error: "El nombre es obligatorio." })
  .trim()
  .min(2, "El nombre debe tener al menos 2 caracteres.")
  .max(120, "El nombre no puede superar 120 caracteres.");

const contrasena = z
  .string({ required_error: "La contraseña es obligatoria." })
  .min(8, "La contraseña debe tener al menos 8 caracteres.")
  .max(72, "La contraseña no puede superar 72 caracteres.")
  .refine(
    (valor) => Buffer.byteLength(valor, "utf8") <= 72,
    "La contraseña no puede superar 72 bytes.",
  );

const contrasenaInicioSesion = z
  .string({ required_error: "La contraseña es obligatoria." })
  .min(1, "La contraseña es obligatoria.")
  .max(72, "La contraseña no puede superar 72 caracteres.")
  .refine(
    (valor) => Buffer.byteLength(valor, "utf8") <= 72,
    "La contraseña no puede superar 72 bytes.",
  );

const telefono = z
  .string({ required_error: "El teléfono es obligatorio." })
  .trim()
  .min(6, "El teléfono debe tener al menos 6 caracteres.")
  .max(25, "El teléfono no puede superar 25 caracteres.");

const direccion = z
  .string({ required_error: "La dirección es obligatoria." })
  .trim()
  .min(4, "La dirección debe tener al menos 4 caracteres.")
  .max(250, "La dirección no puede superar 250 caracteres.");

const ubicacion = {
  telefono,
  direccion,
  latitud: z.number().min(-90).max(90),
  longitud: z.number().min(-180).max(180),
};

const esquemaRegistroDonador = z
  .object({
    rol: z.literal("donador"),
    nombre,
    correo,
    contrasena,
    tipo: z.enum(
      ["supermercado", "restaurante", "central_abasto", "productor"],
      { required_error: "El tipo de donador es obligatorio." },
    ),
    ...ubicacion,
  })
  .strict();

const esquemaRegistroReceptor = z
  .object({
    rol: z.literal("receptor"),
    nombre,
    correo,
    contrasena,
    tipo: z.enum(["banco_alimentos", "albergue", "comedor"], {
      required_error: "El tipo de receptor es obligatorio.",
    }),
    ...ubicacion,
    capacidad: z
      .number()
      .int("La capacidad debe ser un número entero.")
      .positive("La capacidad debe ser mayor que cero."),
  })
  .strict();

export const esquemaRegistro = z.discriminatedUnion("rol", [
  esquemaRegistroDonador,
  esquemaRegistroReceptor,
]);

export const esquemaInicioSesion = z
  .object({
    correo,
    contrasena: contrasenaInicioSesion,
  })
  .strict();

export const esquemaTokenNotificacion = z
  .object({
    token: z
      .string({ required_error: "El token de notificaciones es obligatorio." })
      .trim()
      .min(20, "El token de notificaciones es demasiado corto.")
      .max(512, "El token de notificaciones no puede superar 512 caracteres."),
  })
  .strict();

export const esquemaBuscarProductos = z
  .object({
    buscar: z
      .string()
      .trim()
      .max(100, "La búsqueda no puede superar 100 caracteres.")
      .optional(),
  })
  .strict();

export type DatosRegistro = z.infer<typeof esquemaRegistro>;
export type DatosInicioSesion = z.infer<typeof esquemaInicioSesion>;
export type DatosTokenNotificacion = z.infer<typeof esquemaTokenNotificacion>;
export type DatosBusquedaProductos = z.infer<typeof esquemaBuscarProductos>;
