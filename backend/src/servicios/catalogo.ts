import { grupoConexiones } from "../config/baseDatos.js";
import type { DatosBusquedaProductos } from "./esquemas.js";

export interface CategoriaAlimento {
  id: string;
  nombre: string;
}

export interface ProductoCatalogo {
  id: string;
  nombre: string;
  categoria: string;
  unidad_medida: string;
}

export async function listarCategorias(): Promise<CategoriaAlimento[]> {
  const resultado = await grupoConexiones.query<CategoriaAlimento>(
    `SELECT id, nombre
     FROM categoria_alimento
     ORDER BY nombre ASC`,
  );

  return resultado.rows;
}

export async function listarProductos(
  filtros: DatosBusquedaProductos,
): Promise<ProductoCatalogo[]> {
  const termino = filtros.buscar ? `%${filtros.buscar}%` : null;
  const resultado = await grupoConexiones.query<ProductoCatalogo>(
    `SELECT
       producto.id,
       producto.nombre,
       categoria_alimento.nombre AS categoria,
       producto.unidad_medida
     FROM producto
     JOIN categoria_alimento
       ON categoria_alimento.id = producto.categoria_id
     WHERE $1::TEXT IS NULL
        OR producto.nombre ILIKE $1
     ORDER BY producto.nombre ASC`,
    [termino],
  );

  return resultado.rows;
}
