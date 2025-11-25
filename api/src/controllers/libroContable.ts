import { Request, Response, NextFunction } from "express";
import sendResponse from "../utils/sendResponse";
import pool from "../utils/database";
import boom from "@hapi/boom";

export const listarLibros = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Intentar leer la tabla "LIBRO CONTABLE" (caso sensible)
    const q = `SELECT table_name FROM information_schema.tables WHERE lower(table_name) = 'libro contable' AND table_schema = 'public' LIMIT 1;`;
    const r = await pool.query(q);
    if (r && r.rows && r.rows[0] && r.rows[0].table_name) {
      const tableName = r.rows[0].table_name;
      const datos = await pool.query(`SELECT * FROM "${tableName}" ORDER BY 1`);
      return sendResponse(req, res, { libros: datos.rows });
    }

    // Si no existe la tabla devolver los 4 tipos por defecto
    const defaults = [
      { tipo: 'remuneraciones' },
      { tipo: 'ventas' },
      { tipo: 'honorarios' },
      { tipo: 'compras' },
    ];
    return sendResponse(req, res, { libros: defaults });
  } catch (err: any) {
    return next(boom.badImplementation(err.message));
  }
};

export default { listarLibros };
