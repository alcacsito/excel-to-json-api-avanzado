import pool from "../utils/database";
import { _verificarTabla, _obtenerTodos, _insertarVentas } from "../queries/ventas";
import { Venta } from "../interfaces/venta";

export const verificarTablaExiste = async (): Promise<boolean> => {
  const result = await pool.query(_verificarTabla);
  return result.rows[0].exists;
};

export const obtenerTodos = async (): Promise<Venta[]> => {
  const result = await pool.query(_obtenerTodos);
  return result.rows;
};

export const insertarVentas = async (datos: Venta): Promise<Venta | null> => {
  const values = [
    datos.fecha,
    datos.numero,
    datos.rut,
    datos.nombre,
    datos.exento,
    datos.neto,
    datos.iva,
    datos.otros,
    datos.total
   
  ];

  const result = await pool.query(_insertarVentas, values);
  return (typeof result.rowCount === 'number' && result.rowCount > 0) ? result.rows[0] : null;
};