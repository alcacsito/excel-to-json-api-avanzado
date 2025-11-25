import pool from "../utils/database";
import { Cliente } from "../interfaces/cliente";

let cachedTableName: string | null = null;

async function detectTableName(): Promise<string | null> {
  if (cachedTableName) return cachedTableName;

  const q = `
    SELECT table_name FROM information_schema.tables
    WHERE lower(table_name) = 'cliente' AND table_schema = 'public'
    LIMIT 1;
  `;

  const res = await pool.query(q);
  if (res && res.rows && res.rows[0] && res.rows[0].table_name) {
    cachedTableName = res.rows[0].table_name;
    return cachedTableName;
  }
  return null;
}

export const verificarTablaExiste = async (): Promise<boolean> => {
  const name = await detectTableName();
  return name !== null;
};

export const obtenerTodos = async (): Promise<Cliente[]> => {
  const name = await detectTableName();
  if (!name) throw new Error("Tabla CLIENTE no encontrada");
  const sql = `SELECT id, nombre, rut, empresa FROM "${name}" ORDER BY id ASC;`;
  const result = await pool.query(sql);
  return result.rows;
};

export const insertarCliente = async (cliente: Cliente): Promise<Cliente | null> => {
  const name = await detectTableName();
  if (!name) throw new Error("Tabla CLIENTE no encontrada");
  const sql = `INSERT INTO "${name}" (nombre, rut, empresa) VALUES ($1, $2, $3) RETURNING *;`;
  const values = [cliente.nombre, cliente.rut, cliente.empresa];
  const result = await pool.query(sql, values);
  return (typeof result.rowCount === 'number' && result.rowCount > 0) ? result.rows[0] : null;
};

export const actualizarCliente = async (id: number, cliente: Cliente): Promise<Cliente | null> => {
  const name = await detectTableName();
  if (!name) throw new Error("Tabla CLIENTE no encontrada");
  const sql = `UPDATE "${name}" SET nombre = $1, rut = $2, empresa = $3 WHERE id = $4 RETURNING *;`;
  const values = [cliente.nombre, cliente.rut, cliente.empresa, id];
  const result = await pool.query(sql, values);
  return (typeof result.rowCount === 'number' && result.rowCount > 0) ? result.rows[0] : null;
};
