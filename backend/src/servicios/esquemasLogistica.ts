import { z } from "zod";

const identificador = z
  .string()
  .regex(/^[1-9]\d{0,18}$/, "El identificador no es válido.");

const cantidad = z
  .number()
  .finite()
  .positive("La cantidad debe ser mayor que cero.")
  .max(999_999_999.999, "La cantidad supera el máximo permitido.")
  .refine(
    (valor) => Number(valor.toFixed(3)) === valor,
    "La cantidad admite hasta tres decimales.",
  );

const fechaISO = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha debe usar el formato AAAA-MM-DD.")
  .refine((valor) => {
    const fecha = new Date(`${valor}T00:00:00.000Z`);
    return !Number.isNaN(fecha.getTime()) &&
      fecha.toISOString().slice(0, 10) === valor;
  }, "La fecha no es válida.");

export const esquemaIdentificador = z.object({ id: identificador }).strict();

export const esquemaCrearLote = z
  .object({
    producto_id: identificador,
    cantidad,
    fecha_caducidad: fechaISO,
  })
  .strict();

export const esquemaListarLotes = z
  .object({
    estatus: z
      .enum(["disponible", "asignado", "entregado", "vencido"])
      .optional(),
  })
  .strict();

export const esquemaRadioCercano = z
  .object({
    radio_km: z.coerce.number().finite().min(0.1).max(100).default(10),
  })
  .strict();

export const esquemaCrearNecesidad = z
  .object({
    categoria_id: identificador,
    cantidad_requerida: cantidad,
    vigencia: fechaISO,
  })
  .strict();

export const esquemaSolicitarDonacion = z
  .object({ lote_id: identificador })
  .strict();

export type DatosCrearLote = z.infer<typeof esquemaCrearLote>;
export type DatosListarLotes = z.infer<typeof esquemaListarLotes>;
export type DatosRadioCercano = z.infer<typeof esquemaRadioCercano>;
export type DatosCrearNecesidad = z.infer<typeof esquemaCrearNecesidad>;
export type DatosSolicitarDonacion = z.infer<
  typeof esquemaSolicitarDonacion
>;
