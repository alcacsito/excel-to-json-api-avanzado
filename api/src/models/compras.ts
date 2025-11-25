import pool from "../utils/database";
import { _verificarTabla, _obtenerTodos, _insertarCompra } from "../queries/compras";
import { Compra } from "../interfaces/compra";

export const verificarTablaExiste = async (): Promise<boolean> => {
  const result = await pool.query(_verificarTabla);
  return result.rows[0].exists;
};

export const obtenerTodos = async (): Promise<Compra[]> => {
  const result = await pool.query(_obtenerTodos);
  return result.rows;
};

export const insertarCompra = async (datos: Compra): Promise<Compra | null> => {
  const values = [
    datos.fecha,
    datos.numero,
    datos.rut,
    datos.nombre,
    datos.exento,
    datos.neto,
    datos.iva,
    datos.iva_no_rec,
    datos.otros,
    datos.total,
  ];

  const result = await pool.query(_insertarCompra, values);
  return (typeof result.rowCount === 'number' && result.rowCount > 0) ? result.rows[0] : null;
};
