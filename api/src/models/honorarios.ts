import pool from "../utils/database";
import { _verificarTabla, _obtenerTodos, _insertarHonorario } from "../queries/honorarios";
import { Honorario } from "../interfaces/honorario";

export const verificarTablaExiste = async (): Promise<boolean> => {
  const result = await pool.query(_verificarTabla);
  return result.rows[0].exists;
};

export const obtenerTodos = async (): Promise<Honorario[]> => {
  const result = await pool.query(_obtenerTodos);
  return result.rows;
};

export const insertarHonorario = async (datos: Honorario): Promise<Honorario | null> => {
  const values = [
    datos.rut,
    datos.nombre,
    datos.numero,
    datos.unidad_negocio,
    datos.fecha,
    datos.monto,
    datos.retencion,
    datos.retencion_adicional,
    datos.liquido,
    datos.comentarios,
  ];

  const result = await pool.query(_insertarHonorario, values);
  return (typeof result.rowCount === 'number' && result.rowCount > 0) ? result.rows[0] : null;
};
